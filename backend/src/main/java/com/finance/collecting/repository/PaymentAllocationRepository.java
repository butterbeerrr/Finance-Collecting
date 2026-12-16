package com.finance.collecting.repository;

import com.finance.collecting.entity.PaymentAllocation;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PaymentAllocationRepository extends JpaRepository<PaymentAllocation, Long> {
    List<PaymentAllocation> findByPaymentId(Long paymentId);
    List<PaymentAllocation> findByInvoiceTypeIdAndInvoiceId(String invoiceTypeId, Long invoiceId);
}
