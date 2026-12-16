package com.finance.collecting.repository;

import com.finance.collecting.entity.CompanyContact;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CompanyContactRepository extends JpaRepository<CompanyContact, Long> {
    List<CompanyContact> findByCompanyId(Long companyId);
}
