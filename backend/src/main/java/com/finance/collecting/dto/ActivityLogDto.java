package com.finance.collecting.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;
import lombok.Data;

@Data
public class ActivityLogDto {
    private Long id;
    private String invoiceTypeId;
    private Long invoiceId;
    private String invoiceNo;
    private Long companyId;
    private String companyName;
    private String userId;
    private String userName;
    private String callStatusId;
    private String collectionStatusId;
    private LocalDate actionDate;
    private String note;
    private LocalDateTime createdAt;
}
