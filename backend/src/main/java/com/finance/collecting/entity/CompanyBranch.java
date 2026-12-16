package com.finance.collecting.entity;

import jakarta.persistence.*;
import lombok.Data;

@Entity
@Table(name = "company_branches")
@Data
public class CompanyBranch {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "company_id", nullable = false)
    private Long companyId;

    @Column(name = "branch_name", length = 120, nullable = false)
    private String branchName;

    @Column(name = "full_address", columnDefinition = "TEXT", nullable = false)
    private String fullAddress;

    @Column(name = "is_primary", nullable = false)
    private Boolean isPrimary = false;
}
