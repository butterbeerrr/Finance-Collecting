package com.finance.collecting.service;

import com.finance.collecting.dto.ActivityLogDto;
import com.finance.collecting.dto.CreateActivityLogRequest;
import com.finance.collecting.dto.CreatePaymentRequest;
import com.finance.collecting.dto.PaymentDto;
import com.finance.collecting.entity.ActivityLog;
import com.finance.collecting.entity.Company;
import com.finance.collecting.entity.Invoice;
import com.finance.collecting.entity.InvoiceId;
import com.finance.collecting.repository.ActivityLogRepository;
import com.finance.collecting.repository.CompanyRepository;
import com.finance.collecting.repository.InvoiceRepository;
import com.finance.collecting.security.CurrentUserProvider;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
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
public class ActivityLogService {

    private final ActivityLogRepository activityLogRepository;
    private final InvoiceRepository invoiceRepository;
    private final CompanyRepository companyRepository;
    private final PaymentService paymentService;
    private final CurrentUserProvider currentUserProvider;

    @Transactional(readOnly = true)
    public List<ActivityLogDto> listLogs(String invoiceTypeId, Long invoiceId) {
        List<ActivityLog> logs = (invoiceTypeId != null && invoiceId != null)
                ? activityLogRepository.findByInvoiceTypeIdAndInvoiceIdOrderByCreatedAtDescIdDesc(invoiceTypeId, invoiceId)
                : activityLogRepository.findAllByOrderByCreatedAtDescIdDesc();

        Map<Long, Company> companies = companyRepository.findAll().stream()
                .collect(Collectors.toMap(Company::getId, Function.identity()));
        Map<InvoiceId, Invoice> invoices = invoiceRepository.findAll().stream()
                .collect(Collectors.toMap(
                        i -> new InvoiceId(i.getTypeId(), i.getInvoiceId()),
                        Function.identity()
                ));

        return logs.stream().map(log -> toDto(log, companies, invoices)).toList();
    }

    @Transactional
    public ActivityLogDto createLog(CreateActivityLogRequest req) {
        if (req.getInvoiceTypeId() == null || req.getInvoiceId() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "invoiceTypeId and invoiceId are required");
        }
        if (req.getNote() == null || req.getNote().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "note is required");
        }

        InvoiceId invKey = new InvoiceId(req.getInvoiceTypeId(), req.getInvoiceId());
        Invoice invoice = invoiceRepository.findById(invKey)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Invoice not found"));

        String userId = currentUserProvider.resolveUserId(req.getUserId());
        String userName = currentUserProvider.resolveUserName(req.getUserName());
        String collectionStatus = req.getCollectionStatusId() != null && !req.getCollectionStatusId().isBlank()
                ? req.getCollectionStatusId() : invoice.getCollectionStatusId();
        if ("11".equals(collectionStatus)) {
            currentUserProvider.requireAdmin("write off invoices");
        }
        LocalDate actionDate = req.getActionDate() != null ? req.getActionDate() : LocalDate.now();

        if (("08".equals(collectionStatus) || "09".equals(collectionStatus))
                && req.getPaymentAmount() != null
                && req.getPaymentAmount().compareTo(BigDecimal.ZERO) > 0) {
            CreatePaymentRequest payReq = new CreatePaymentRequest();
            payReq.setCompanyId(invoice.getCompanyId());
            payReq.setPaymentDate(actionDate);
            payReq.setTotalAmount(req.getPaymentAmount());
            payReq.setPaymentMethod(req.getPaymentMethod());
            payReq.setReferenceNo(req.getReferenceNo());
            payReq.setCreatedByUserId(userId);
            payReq.setCreatedByName(userName);

            CreatePaymentRequest.AllocationItem alloc = new CreatePaymentRequest.AllocationItem();
            alloc.setTypeId(invoice.getTypeId());
            alloc.setInvoiceId(invoice.getInvoiceId());
            alloc.setAllocatedAmount(req.getPaymentAmount());
            payReq.setAllocations(List.of(alloc));

            PaymentDto savedPay = paymentService.recordPayment(payReq);
            Invoice refreshed = invoiceRepository.findById(invKey).orElse(invoice);

            ActivityLog noteLog = new ActivityLog();
            noteLog.setInvoiceTypeId(refreshed.getTypeId());
            noteLog.setInvoiceId(refreshed.getInvoiceId());
            noteLog.setCompanyId(refreshed.getCompanyId());
            noteLog.setUserId(userId);
            noteLog.setUserName(userName);
            noteLog.setCallStatusId(req.getCallStatusId());
            noteLog.setCollectionStatusId(refreshed.getCollectionStatusId());
            noteLog.setActionDate(actionDate);
            noteLog.setNote(req.getNote().trim() + " | " + savedPay.getPaymentNo());
            noteLog.setCreatedAt(LocalDateTime.now());
            ActivityLog saved = activityLogRepository.save(noteLog);
            return toSingleDto(saved, refreshed);
        }

        invoice.setCollectionStatusId(collectionStatus);
        invoice.setActionDate(actionDate);
        invoiceRepository.save(invoice);

        ActivityLog logEntry = new ActivityLog();
        logEntry.setInvoiceTypeId(invoice.getTypeId());
        logEntry.setInvoiceId(invoice.getInvoiceId());
        logEntry.setCompanyId(req.getCompanyId() != null ? req.getCompanyId() : invoice.getCompanyId());
        logEntry.setUserId(userId);
        logEntry.setUserName(userName);
        logEntry.setCallStatusId(req.getCallStatusId());
        logEntry.setCollectionStatusId(collectionStatus);
        logEntry.setActionDate(actionDate);
        logEntry.setNote(req.getNote().trim());
        logEntry.setCreatedAt(LocalDateTime.now());
        ActivityLog saved = activityLogRepository.save(logEntry);

        return toSingleDto(saved, invoice);
    }

    private ActivityLogDto toSingleDto(ActivityLog log, Invoice invoice) {
        Map<Long, Company> companies = log.getCompanyId() == null ? Map.of() :
                companyRepository.findById(log.getCompanyId()).map(c -> Map.of(c.getId(), c)).orElse(Map.of());
        Map<InvoiceId, Invoice> invoices = Map.of(new InvoiceId(invoice.getTypeId(), invoice.getInvoiceId()), invoice);
        return toDto(log, companies, invoices);
    }

    private ActivityLogDto toDto(ActivityLog log, Map<Long, Company> companies, Map<InvoiceId, Invoice> invoices) {
        ActivityLogDto dto = new ActivityLogDto();
        dto.setId(log.getId());
        dto.setInvoiceTypeId(log.getInvoiceTypeId());
        dto.setInvoiceId(log.getInvoiceId());
        Invoice inv = invoices.get(new InvoiceId(log.getInvoiceTypeId(), log.getInvoiceId()));
        dto.setInvoiceNo(inv != null ? inv.getInvoiceNo() : log.getInvoiceTypeId() + "-" + log.getInvoiceId());
        dto.setCompanyId(log.getCompanyId());
        Company comp = log.getCompanyId() != null ? companies.get(log.getCompanyId()) : null;
        dto.setCompanyName(comp != null ? comp.getName() : null);
        dto.setUserId(log.getUserId());
        dto.setUserName(log.getUserName());
        dto.setCallStatusId(log.getCallStatusId());
        dto.setCollectionStatusId(log.getCollectionStatusId());
        dto.setActionDate(log.getActionDate());
        dto.setNote(log.getNote());
        dto.setCreatedAt(log.getCreatedAt());
        return dto;
    }
}
