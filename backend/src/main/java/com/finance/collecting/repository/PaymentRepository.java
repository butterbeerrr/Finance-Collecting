package com.finance.collecting.repository;

import com.finance.collecting.entity.Payment;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PaymentRepository extends JpaRepository<Payment, Long> {
    List<Payment> findAllByOrderByPaymentDateDescIdDesc();
    List<Payment> findByCompanyIdOrderByPaymentDateDesc(Long companyId);
}
