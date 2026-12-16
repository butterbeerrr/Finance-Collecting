package com.finance.collecting.dto;

import java.time.LocalDate;
import lombok.Data;

@Data
public class TaxEditRequest {
    private LocalDate taxActivatedDate;
    private String taxInvoiceNo;
    private String userId;
    private String userName;
}
