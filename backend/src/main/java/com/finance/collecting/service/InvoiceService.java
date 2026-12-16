package com.finance.collecting.service;

import com.finance.collecting.dto.*;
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
public class InvoiceService {

    private final InvoiceRepository invoiceRepository;
    private final CompanyRepository companyRepository;
    private final CompanyContactRepository contactRepository;
    private final CompanyBranchRepository branchRepository;
    private final ActivityLogRepository activityLogRepository;
    private final CurrentUserProvider currentUserProvider;

    @Transactional(readOnly = true)
    public List<InvoiceDto> listInvoices() {
        Map<Long, Company> companies = companyRepository.findAll().stream()
                .collect(Collectors.toMap(Company::getId, Function.identity()));
        Map<Long, CompanyContact> contacts = contactRepository.findAll().stream()
                .collect(Collectors.toMap(CompanyContact::getId, Function.identity()));
        Map<Long, CompanyBranch> branches = branchRepository.findAll().stream()
                .collect(Collectors.toMap(CompanyBranch::getId, Function.identity()));

        return invoiceRepository.findAll().stream()
                .map(inv -> toDto(inv, companies, contacts, branches))
                .toList();
    }

    @Transactional(readOnly = true)
    public InvoiceDto getInvoice(String typeId, Long invoiceId) {
        Invoice invoice = findInvoiceOrThrow(typeId, invoiceId);
        return toSingleDto(invoice);
    }

    @Transactional
    public List<InvoiceDto> activateTax(TaxActivationRequest req) {
        currentUserProvider.requireAdmin("activate tax invoices");
        if (req.getInvoices() == null || req.getInvoices().isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "invoices list is required");
        }
        LocalDate actDate = req.getTaxActivatedDate() != null ? req.getTaxActivatedDate() : LocalDate.now();
        String baseFaktur = req.getTaxInvoiceNo() != null && !req.getTaxInvoiceNo().isBlank()
                ? req.getTaxInvoiceNo().trim() : "010.002-26.44559001";
        String userId = currentUserProvider.resolveUserId(req.getUserId());
        String userName = currentUserProvider.resolveUserName(req.getUserName());

        List<InvoiceDto> updated = new ArrayList<>();
        for (int i = 0; i < req.getInvoices().size(); i++) {
            InvoiceId key = req.getInvoices().get(i);
            Invoice inv = findInvoiceOrThrow(key.getTypeId(), key.getInvoiceId());
            if (!"non_active".equals(inv.getTaxStatus())) {
                continue;
            }
            String fakturNo = i == 0 ? baseFaktur : baseFaktur + "-" + (i + 1);
            inv.setTaxStatus("active");
            inv.setTaxActivatedDate(actDate);
            inv.setTaxInvoiceNo(fakturNo);
            inv.setCollectionStatusId("01");
            inv.setActionDate(actDate);
            int topDays = inv.getTermOfPaymentValue() != null ? inv.getTermOfPaymentValue() : 0;
            inv.setDueDate(actDate.plusDays(topDays));
            inv = invoiceRepository.save(inv);

            ActivityLog logEntry = new ActivityLog();
            logEntry.setInvoiceTypeId(inv.getTypeId());
            logEntry.setInvoiceId(inv.getInvoiceId());
            logEntry.setCompanyId(inv.getCompanyId());
            logEntry.setUserId(userId);
            logEntry.setUserName(userName);
            logEntry.setCallStatusId("8");
            logEntry.setCollectionStatusId("01");
            logEntry.setActionDate(actDate);
            logEntry.setNote(String.format(
                    "Activated Faktur Pajak %s on %s. Due date set to %s.",
                    fakturNo, actDate, inv.getDueDate()
            ));
            logEntry.setCreatedAt(LocalDateTime.now());
            activityLogRepository.save(logEntry);

            updated.add(toSingleDto(inv));
        }
        return updated;
    }

    @Transactional
    public InvoiceDto editTax(String typeId, Long invoiceId, TaxEditRequest req) {
        currentUserProvider.requireAdmin("edit tax invoices");
        Invoice inv = findInvoiceOrThrow(typeId, invoiceId);
        LocalDate actDate = req.getTaxActivatedDate() != null
                ? req.getTaxActivatedDate()
                : (inv.getTaxActivatedDate() != null ? inv.getTaxActivatedDate() : LocalDate.now());
        String fakturNo = req.getTaxInvoiceNo() != null && !req.getTaxInvoiceNo().isBlank()
                ? req.getTaxInvoiceNo().trim() : inv.getTaxInvoiceNo();
        String userId = currentUserProvider.resolveUserId(req.getUserId());
        String userName = currentUserProvider.resolveUserName(req.getUserName());

        inv.setTaxActivatedDate(actDate);
        inv.setTaxInvoiceNo(fakturNo);
        int topDays = inv.getTermOfPaymentValue() != null ? inv.getTermOfPaymentValue() : 0;
        inv.setDueDate(actDate.plusDays(topDays));
        inv = invoiceRepository.save(inv);

        ActivityLog logEntry = new ActivityLog();
        logEntry.setInvoiceTypeId(inv.getTypeId());
        logEntry.setInvoiceId(inv.getInvoiceId());
        logEntry.setCompanyId(inv.getCompanyId());
        logEntry.setUserId(userId);
        logEntry.setUserName(userName);
        logEntry.setCallStatusId("8");
        logEntry.setCollectionStatusId(inv.getCollectionStatusId());
        logEntry.setActionDate(actDate);
        logEntry.setNote(String.format(
                "Updated Faktur Pajak to %s (Activation Date: %s, Due Date: %s).",
                fakturNo, actDate, inv.getDueDate()
        ));
        logEntry.setCreatedAt(LocalDateTime.now());
        activityLogRepository.save(logEntry);

        return toSingleDto(inv);
    }

    @Transactional
    public InvoiceDto toggleDispute(String typeId, Long invoiceId, DisputeToggleRequest req) {
        Invoice inv = findInvoiceOrThrow(typeId, invoiceId);
        boolean currentlyDisputed = "06".equals(inv.getCollectionStatusId());
        String nextStatus = currentlyDisputed ? "02" : "06";
        inv.setCollectionStatusId(nextStatus);
        inv = invoiceRepository.save(inv);

        String userId = currentUserProvider.resolveUserId(req != null ? req.getUserId() : null);
        String userName = currentUserProvider.resolveUserName(req != null ? req.getUserName() : null);

        ActivityLog logEntry = new ActivityLog();
        logEntry.setInvoiceTypeId(inv.getTypeId());
        logEntry.setInvoiceId(inv.getInvoiceId());
        logEntry.setCompanyId(inv.getCompanyId());
        logEntry.setUserId(userId);
        logEntry.setUserName(userName);
        logEntry.setCallStatusId("8");
        logEntry.setCollectionStatusId(nextStatus);
        logEntry.setActionDate(inv.getActionDate());
        logEntry.setNote(currentlyDisputed
                ? "Cleared dispute flag; resumed collecting."
                : "Marked invoice as Disputed.");
        logEntry.setCreatedAt(LocalDateTime.now());
        activityLogRepository.save(logEntry);

        return toSingleDto(inv);
    }

    private Invoice findInvoiceOrThrow(String typeId, Long invoiceId) {
        return invoiceRepository.findById(new InvoiceId(typeId, invoiceId))
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Invoice not found: " + typeId + "-" + invoiceId
                ));
    }

    private InvoiceDto toSingleDto(Invoice inv) {
        Map<Long, Company> companies = inv.getCompanyId() == null ? Map.of() :
                companyRepository.findById(inv.getCompanyId()).map(c -> Map.of(c.getId(), c)).orElse(Map.of());
        Map<Long, CompanyContact> contacts = inv.getCompanyContactId() == null ? Map.of() :
                contactRepository.findById(inv.getCompanyContactId()).map(c -> Map.of(c.getId(), c)).orElse(Map.of());
        Map<Long, CompanyBranch> branches = inv.getCompanyBranchId() == null ? Map.of() :
                branchRepository.findById(inv.getCompanyBranchId()).map(b -> Map.of(b.getId(), b)).orElse(Map.of());
        return toDto(inv, companies, contacts, branches);
    }

    private InvoiceDto toDto(
            Invoice inv,
            Map<Long, Company> companies,
            Map<Long, CompanyContact> contacts,
            Map<Long, CompanyBranch> branches
    ) {
        InvoiceDto dto = new InvoiceDto();
        dto.setId(inv.getTypeId() + "-" + inv.getInvoiceId());
        dto.setTypeId(inv.getTypeId());
        dto.setInvoiceId(inv.getInvoiceId());
        dto.setInvoiceNo(inv.getInvoiceNo());
        dto.setInvoiceDate(inv.getInvoiceDate());
        dto.setTermOfPaymentValue(inv.getTermOfPaymentValue());
        dto.setCustomerName(inv.getCustomerName());
        dto.setGrandPrice(inv.getGrandPrice());
        dto.setDownPayment(inv.getDownPayment());
        dto.setRemainingBalance(inv.getRemainingBalance());

        BigDecimal paidAmount = inv.getGrandPrice().subtract(inv.getRemainingBalance()).max(BigDecimal.ZERO);
        dto.setPaidAmount(paidAmount);

        String paymentStatus;
        if (inv.getRemainingBalance().compareTo(BigDecimal.ZERO) <= 0) {
            paymentStatus = "paid";
        } else if (paidAmount.compareTo(BigDecimal.ZERO) > 0) {
            paymentStatus = "partially_paid";
        } else {
            paymentStatus = "unpaid";
        }
        dto.setPaymentStatus(paymentStatus);

        dto.setMarketingName(inv.getMarketingName());
        dto.setCompanyId(inv.getCompanyId());
        dto.setCompanyContactId(inv.getCompanyContactId());
        dto.setCompanyBranchId(inv.getCompanyBranchId());
        dto.setTaxStatus(inv.getTaxStatus());
        dto.setTaxInvoiceNo(inv.getTaxInvoiceNo());
        dto.setTaxActivatedDate(inv.getTaxActivatedDate());
        dto.setDueDate(inv.getDueDate());
        dto.setCollectionStatusId(inv.getCollectionStatusId());
        dto.setActionDate(inv.getActionDate());
        dto.setDisputed("06".equals(inv.getCollectionStatusId()));
        dto.setPromiseToPayDate("04".equals(inv.getCollectionStatusId()) ? inv.getActionDate() : null);

        Company comp = inv.getCompanyId() != null ? companies.get(inv.getCompanyId()) : null;
        dto.setCompanyName(comp != null ? comp.getName() : inv.getCustomerName());

        CompanyContact contact = inv.getCompanyContactId() != null ? contacts.get(inv.getCompanyContactId()) : null;
        if (contact != null) {
            dto.setContactName(contact.getName());
            dto.setContactEmail(contact.getEmail());
            dto.setContactWhatsapp(contact.getWhatsappNumber());
        }

        CompanyBranch branch = inv.getCompanyBranchId() != null ? branches.get(inv.getCompanyBranchId()) : null;
        if (branch != null) {
            dto.setBranchName(branch.getBranchName());
            dto.setBranchAddress(branch.getFullAddress());
        }

        return dto;
    }
}
