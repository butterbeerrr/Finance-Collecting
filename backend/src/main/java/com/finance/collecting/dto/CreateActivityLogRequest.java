package com.finance.collecting.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import lombok.Data;

@Data
public class CreateActivityLogRequest {
    private String invoiceTypeId;
    private Long invoiceId;
    private Long companyId;
    private String userId;
    private String userName;
    private String callStatusId;
    private String collectionStatusId;
    private LocalDate actionDate;
    private String note;
    private BigDecimal paymentAmount;
    private String paymentMethod;
    private String referenceNo;
}
