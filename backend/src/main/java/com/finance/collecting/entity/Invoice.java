package com.finance.collecting.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import lombok.Data;

@Entity
@Table(name = "invoices")
@IdClass(InvoiceId.class)
@Data
public class Invoice {
    @Id
    @Column(name = "type_id", length = 2, nullable = false)
    private String typeId;

    @Id
    @Column(name = "invoice_id", nullable = false)
    private Long invoiceId;

    @Column(name = "invoice_no", length = 50, nullable = false)
    private String invoiceNo;

    @Column(name = "invoice_date", nullable = false)
    private LocalDate invoiceDate;

    @Column(name = "term_of_payment_value", nullable = false)
    private Integer termOfPaymentValue = 0;

    @Column(name = "customer_name", length = 150, nullable = false)
    private String customerName;

    @Column(name = "grand_price", precision = 18, scale = 2, nullable = false)
    private BigDecimal grandPrice;

    @Column(name = "down_payment", precision = 18, scale = 2, nullable = false)
    private BigDecimal downPayment = BigDecimal.ZERO;

    @Column(name = "remaining_balance", precision = 18, scale = 2, nullable = false)
    private BigDecimal remainingBalance;

    @Column(name = "marketing_name", length = 100)
    private String marketingName;

    @Column(name = "company_id")
    private Long companyId;

    @Column(name = "company_contact_id")
    private Long companyContactId;

    @Column(name = "company_branch_id")
    private Long companyBranchId;

    @Column(name = "tax_status", length = 20, nullable = false)
    private String taxStatus = "non_active";

    @Column(name = "tax_invoice_no", length = 60)
    private String taxInvoiceNo;

    @Column(name = "tax_activated_date")
    private LocalDate taxActivatedDate;

    @Column(name = "due_date")
    private LocalDate dueDate;

    @Column(name = "collection_status_id", length = 2, nullable = false)
    private String collectionStatusId = "01";

    @Column(name = "action_date")
    private LocalDate actionDate;
}
