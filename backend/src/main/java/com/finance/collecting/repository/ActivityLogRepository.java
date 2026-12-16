package com.finance.collecting.repository;

import com.finance.collecting.entity.ActivityLog;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ActivityLogRepository extends JpaRepository<ActivityLog, Long> {
    List<ActivityLog> findAllByOrderByCreatedAtDescIdDesc();
    List<ActivityLog> findByInvoiceTypeIdAndInvoiceIdOrderByCreatedAtDescIdDesc(String invoiceTypeId, Long invoiceId);
}
