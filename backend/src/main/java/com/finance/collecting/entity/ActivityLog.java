package com.finance.collecting.entity;

import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.LocalDateTime;
import lombok.Data;

@Entity
@Table(name = "activity_logs")
@Data
public class ActivityLog {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "invoice_type_id", length = 2, nullable = false)
    private String invoiceTypeId;

    @Column(name = "invoice_id", nullable = false)
    private Long invoiceId;

    @Column(name = "company_id")
    private Long companyId;

    @Column(name = "user_id", length = 60, nullable = false)
    private String userId;

    @Column(name = "user_name", length = 120, nullable = false)
    private String userName;

    @Column(name = "call_status_id", length = 2)
    private String callStatusId;

    @Column(name = "collection_status_id", length = 2)
    private String collectionStatusId;

    @Column(name = "action_date")
    private LocalDate actionDate;

    @Column(columnDefinition = "TEXT", nullable = false)
    private String note;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();
}
