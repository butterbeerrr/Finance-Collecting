package com.finance.collecting.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import lombok.Data;

@Data
public class CreatePaymentRequest {
    private Long companyId;
    private LocalDate paymentDate;
    private BigDecimal totalAmount;
    private String paymentMethod;
    private String referenceNo;
    private String proofUrl;
    private String createdByUserId;
    private String createdByName;
    private List<AllocationItem> allocations;

    @Data
    public static class AllocationItem {
        private String typeId;
        private Long invoiceId;
        private BigDecimal allocatedAmount;
    }
}
