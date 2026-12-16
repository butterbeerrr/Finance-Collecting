package com.finance.collecting.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import lombok.Data;

@Entity
@Table(name = "companies")
@Data
public class Company {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(length = 150, nullable = false, unique = true)
    private String name;

    @Column(length = 30)
    private String npwp;

    @Column(name = "credit_limit", precision = 18, scale = 2, nullable = false)
    private BigDecimal creditLimit = BigDecimal.ZERO;

    @Column(name = "payment_score", length = 20, nullable = false)
    private String paymentScore = "good";
}
