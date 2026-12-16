package com.finance.collecting.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import lombok.Data;

@Data
public class PaymentDto {
    private Long id;
    private String paymentNo;
    private LocalDate paymentDate;
    private Long companyId;
    private String companyName;
    private BigDecimal totalAmount;
    private String paymentMethod;
    private String referenceNo;
    private String proofUrl;
    private String createdByUserId;
    private String createdByName;
    private LocalDateTime createdAt;
    private List<AllocationDetail> allocations;

    @Data
    public static class AllocationDetail {
        private String invoiceTypeId;
        private Long invoiceId;
        private String invoiceNo;
        private BigDecimal allocatedAmount;
    }
}
