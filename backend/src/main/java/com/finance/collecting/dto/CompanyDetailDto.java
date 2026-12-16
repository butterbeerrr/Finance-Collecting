package com.finance.collecting.dto;

import com.finance.collecting.entity.CompanyBranch;
import com.finance.collecting.entity.CompanyContact;
import java.math.BigDecimal;
import java.util.List;
import lombok.Data;

@Data
public class CompanyDetailDto {
    private Long id;
    private String name;
    private String npwp;
    private BigDecimal creditLimit;
    private String paymentScore;
    private BigDecimal currentDebt;
    private long invoiceCount;
    private List<CompanyBranch> branches;
    private List<CompanyContact> contacts;
}
