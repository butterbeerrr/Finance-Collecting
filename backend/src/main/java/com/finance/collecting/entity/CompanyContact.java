package com.finance.collecting.entity;

import jakarta.persistence.*;
import lombok.Data;

@Entity
@Table(name = "company_contacts")
@Data
public class CompanyContact {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "company_id", nullable = false)
    private Long companyId;

    @Column(name = "company_branch_id")
    private Long companyBranchId;

    @Column(length = 120, nullable = false)
    private String name;

    @Column(length = 120)
    private String email;

    @Column(name = "whatsapp_number", length = 30)
    private String whatsappNumber;

    @Column(name = "is_primary", nullable = false)
    private Boolean isPrimary = false;
}
