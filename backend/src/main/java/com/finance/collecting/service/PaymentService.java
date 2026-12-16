package com.finance.collecting.service;

import com.finance.collecting.dto.CreatePaymentRequest;
import com.finance.collecting.dto.PaymentDto;
import com.finance.collecting.entity.*;
import com.finance.collecting.repository.*;
import com.finance.collecting.security.CurrentUserProvider;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@RequiredArgsConstructor
public class PaymentService {

    private final PaymentRepository paymentRepository;
    private final PaymentAllocationRepository allocationRepository;
    private final InvoiceRepository invoiceRepository;
    private final CompanyRepository companyRepository;
    private final ActivityLogRepository activityLogRepository;
    private final CurrentUserProvider currentUserProvider;

    @Transactional(readOnly = true)
    public List<PaymentDto> listPayments() {
        Map<Long, Company> companies = companyRepository.findAll().stream()
                .collect(Collectors.toMap(Company::getId, Function.identity()));
        Map<InvoiceId, Invoice> invoices = invoiceRepository.findAll().stream()
                .collect(Collectors.toMap(
                        inv -> new InvoiceId(inv.getTypeId(), inv.getInvoiceId()),
                        Function.identity()
                ));

        return paymentRepository.findAllByOrderByPaymentDateDescIdDesc().stream()
                .map(payment -> toDto(payment, companies, invoices))
                .toList();
    }

    @Transactional
    public PaymentDto recordPayment(CreatePaymentRequest req) {
        if (req.getCompanyId() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "companyId is required");
        }
        if (req.getTotalAmount() == null || req.getTotalAmount().compareTo(BigDecimal.ZERO) <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "totalAmount must be greater than 0");
        }
        if (req.getAllocations() == null || req.getAllocations().isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "At least one invoice allocation is required");
        }

        Company company = companyRepository.findById(req.getCompanyId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Company not found"));

        BigDecimal allocatedSum = req.getAllocations().stream()
                .map(a -> a.getAllocatedAmount() != null ? a.getAllocatedAmount() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        if (allocatedSum.compareTo(BigDecimal.ZERO) <= 0 || allocatedSum.compareTo(req.getTotalAmount()) > 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Allocated sum must be > 0 and <= totalAmount"
            );
        }

        LocalDate paymentDate = req.getPaymentDate() != null ? req.getPaymentDate() : LocalDate.now();
        String userId = currentUserProvider.resolveUserId(req.getCreatedByUserId());
        String userName = currentUserProvider.resolveUserName(req.getCreatedByName());

        Payment payment = new Payment();
        payment.setPaymentNo(generatePaymentNo(paymentDate));
        payment.setPaymentDate(paymentDate);
        payment.setCompanyId(company.getId());
        payment.setTotalAmount(req.getTotalAmount());
        payment.setPaymentMethod(req.getPaymentMethod() != null && !req.getPaymentMethod().isBlank()
                ? req.getPaymentMethod() : "Bank Transfer (BCA)");
        payment.setReferenceNo(req.getReferenceNo());
        payment.setProofUrl(req.getProofUrl());
        payment.setCreatedByUserId(userId);
        payment.setCreatedByName(userName);
        payment.setCreatedAt(LocalDateTime.now());
        payment = paymentRepository.save(payment);

        List<PaymentAllocation> savedAllocations = new ArrayList<>();
        List<Invoice> updatedInvoices = new ArrayList<>();

        for (CreatePaymentRequest.AllocationItem item : req.getAllocations()) {
            if (item.getAllocatedAmount() == null || item.getAllocatedAmount().compareTo(BigDecimal.ZERO) <= 0) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Each allocatedAmount must be > 0");
            }
            InvoiceId invKey = new InvoiceId(item.getTypeId(), item.getInvoiceId());
            Invoice invoice = invoiceRepository.findById(invKey)
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND,
                            "Invoice not found: " + item.getTypeId() + "-" + item.getInvoiceId()
                    ));
            if (item.getAllocatedAmount().compareTo(invoice.getRemainingBalance()) > 0) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Allocated amount exceeds remaining balance for " + invoice.getInvoiceNo()
                );
            }

            PaymentAllocation allocation = new PaymentAllocation();
            allocation.setPaymentId(payment.getId());
            allocation.setInvoiceTypeId(invoice.getTypeId());
            allocation.setInvoiceId(invoice.getInvoiceId());
            allocation.setAllocatedAmount(item.getAllocatedAmount());
            savedAllocations.add(allocationRepository.save(allocation));

            BigDecimal newRemaining = invoice.getRemainingBalance().subtract(item.getAllocatedAmount());
            invoice.setRemainingBalance(newRemaining);
            invoice.setCollectionStatusId(newRemaining.compareTo(BigDecimal.ZERO) == 0 ? "09" : "08");
            invoice.setActionDate(paymentDate);
            updatedInvoices.add(invoiceRepository.save(invoice));

            ActivityLog logEntry = new ActivityLog();
            logEntry.setInvoiceTypeId(invoice.getTypeId());
            logEntry.setInvoiceId(invoice.getInvoiceId());
            logEntry.setCompanyId(invoice.getCompanyId());
            logEntry.setUserId(userId);
            logEntry.setUserName(userName);
            logEntry.setCallStatusId("8");
            logEntry.setCollectionStatusId(invoice.getCollectionStatusId());
            logEntry.setActionDate(paymentDate);
            logEntry.setNote(String.format(
                    "Allocated Rp %s from %s (%s). Remaining balance: Rp %s.",
                    item.getAllocatedAmount().toPlainString(),
                    payment.getPaymentNo(),
                    payment.getPaymentMethod(),
                    newRemaining.toPlainString()
            ));
            logEntry.setCreatedAt(LocalDateTime.now());
            activityLogRepository.save(logEntry);
        }

        Map<InvoiceId, Invoice> invoiceMap = updatedInvoices.stream()
                .collect(Collectors.toMap(i -> new InvoiceId(i.getTypeId(), i.getInvoiceId()), Function.identity()));
        return toDto(payment, Map.of(company.getId(), company), invoiceMap, savedAllocations);
    }

    private String generatePaymentNo(LocalDate paymentDate) {
        int year = paymentDate.getYear();
        long seq = 412 + paymentRepository.count() + 1;
        while (true) {
            String candidate = String.format("PAY-%d-%04d", year, seq);
            boolean exists = paymentRepository.findAll().stream()
                    .anyMatch(p -> candidate.equals(p.getPaymentNo()));
            if (!exists) {
                return candidate;
            }
            seq++;
        }
    }

    private PaymentDto toDto(Payment payment, Map<Long, Company> companies, Map<InvoiceId, Invoice> invoices) {
        List<PaymentAllocation> allocations = allocationRepository.findByPaymentId(payment.getId());
        return toDto(payment, companies, invoices, allocations);
    }

    private PaymentDto toDto(
            Payment payment,
            Map<Long, Company> companies,
            Map<InvoiceId, Invoice> invoices,
            List<PaymentAllocation> allocations
    ) {
        PaymentDto dto = new PaymentDto();
        dto.setId(payment.getId());
        dto.setPaymentNo(payment.getPaymentNo());
        dto.setPaymentDate(payment.getPaymentDate());
        dto.setCompanyId(payment.getCompanyId());
        Company comp = companies.get(payment.getCompanyId());
        dto.setCompanyName(comp != null ? comp.getName() : null);
        dto.setTotalAmount(payment.getTotalAmount());
        dto.setPaymentMethod(payment.getPaymentMethod());
        dto.setReferenceNo(payment.getReferenceNo());
        dto.setProofUrl(payment.getProofUrl());
        dto.setCreatedByUserId(payment.getCreatedByUserId());
        dto.setCreatedByName(payment.getCreatedByName());
        dto.setCreatedAt(payment.getCreatedAt());
        dto.setAllocations(allocations.stream().map(a -> {
            PaymentDto.AllocationDetail detail = new PaymentDto.AllocationDetail();
            detail.setInvoiceTypeId(a.getInvoiceTypeId());
            detail.setInvoiceId(a.getInvoiceId());
            Invoice inv = invoices.get(new InvoiceId(a.getInvoiceTypeId(), a.getInvoiceId()));
            detail.setInvoiceNo(inv != null ? inv.getInvoiceNo() : a.getInvoiceTypeId() + "-" + a.getInvoiceId());
            detail.setAllocatedAmount(a.getAllocatedAmount());
            return detail;
        }).toList());
        return dto;
    }
}
