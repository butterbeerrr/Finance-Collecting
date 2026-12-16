package com.finance.collecting.repository;

import com.finance.collecting.entity.Invoice;
import com.finance.collecting.entity.InvoiceId;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface InvoiceRepository extends JpaRepository<Invoice, InvoiceId> {
    List<Invoice> findByCompanyId(Long companyId);
    List<Invoice> findByTaxStatus(String taxStatus);
}
