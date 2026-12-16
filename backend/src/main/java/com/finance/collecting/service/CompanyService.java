package com.finance.collecting.service;

import com.finance.collecting.dto.CompanyDetailDto;
import com.finance.collecting.entity.Company;
import com.finance.collecting.entity.Invoice;
import com.finance.collecting.repository.CompanyBranchRepository;
import com.finance.collecting.repository.CompanyContactRepository;
import com.finance.collecting.repository.CompanyRepository;
import com.finance.collecting.repository.InvoiceRepository;
import java.math.BigDecimal;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@RequiredArgsConstructor
public class CompanyService {

    private final CompanyRepository companyRepository;
    private final CompanyBranchRepository branchRepository;
    private final CompanyContactRepository contactRepository;
    private final InvoiceRepository invoiceRepository;

    @Transactional(readOnly = true)
    public List<CompanyDetailDto> listCompanies() {
        return companyRepository.findAll().stream()
                .map(this::toDetailDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public CompanyDetailDto getCompany(Long id) {
        Company company = companyRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Company not found: " + id));
        return toDetailDto(company);
    }

    private CompanyDetailDto toDetailDto(Company company) {
        List<Invoice> invoices = invoiceRepository.findByCompanyId(company.getId());
        BigDecimal currentDebt = invoices.stream()
                .filter(i -> i.getRemainingBalance().compareTo(BigDecimal.ZERO) > 0
                        && !"11".equals(i.getCollectionStatusId()))
                .map(Invoice::getRemainingBalance)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        CompanyDetailDto dto = new CompanyDetailDto();
        dto.setId(company.getId());
        dto.setName(company.getName());
        dto.setNpwp(company.getNpwp());
        dto.setCreditLimit(company.getCreditLimit());
        dto.setPaymentScore(company.getPaymentScore());
        dto.setCurrentDebt(currentDebt);
        dto.setInvoiceCount(invoices.size());
        dto.setBranches(branchRepository.findByCompanyId(company.getId()));
        dto.setContacts(contactRepository.findByCompanyId(company.getId()));
        return dto;
    }
}
