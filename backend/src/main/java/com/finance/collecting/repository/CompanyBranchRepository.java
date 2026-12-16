package com.finance.collecting.repository;

import com.finance.collecting.entity.CompanyBranch;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CompanyBranchRepository extends JpaRepository<CompanyBranch, Long> {
    List<CompanyBranch> findByCompanyId(Long companyId);
}
