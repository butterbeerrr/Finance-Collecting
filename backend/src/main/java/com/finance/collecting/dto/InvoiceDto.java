package com.finance.collecting.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import lombok.Data;

@Data
public class InvoiceDto {
    private String id;
    private String typeId;
    private Long invoiceId;
    private String invoiceNo;
    private LocalDate invoiceDate;
    private Integer termOfPaymentValue;
    private String customerName;
    private BigDecimal grandPrice;
    private BigDecimal downPayment;
    private BigDecimal remainingBalance;
    private BigDecimal paidAmount;
    private String paymentStatus;
    private String marketingName;
    private Long companyId;
    private Long companyContactId;
    private Long companyBranchId;
    private String taxStatus;
    private String taxInvoiceNo;
    private LocalDate taxActivatedDate;
    private LocalDate dueDate;
    private String collectionStatusId;
    private LocalDate actionDate;
    private boolean disputed;
    private LocalDate promiseToPayDate;
    private String companyName;
    private String contactName;
    private String contactEmail;
    private String contactWhatsapp;
    private String branchName;
    private String branchAddress;
}
