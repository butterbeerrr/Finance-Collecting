package com.finance.collecting.dto;

import com.finance.collecting.entity.InvoiceId;
import java.time.LocalDate;
import java.util.List;
import lombok.Data;

@Data
public class TaxActivationRequest {
    private List<InvoiceId> invoices;
    private LocalDate taxActivatedDate;
    private String taxInvoiceNo;
    private String userId;
    private String userName;
}
