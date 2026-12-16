package com.finance.collecting.controller;

import com.finance.collecting.dto.CompanyDetailDto;
import com.finance.collecting.service.CompanyService;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/companies")
@RequiredArgsConstructor
public class CompanyController {

    private final CompanyService companyService;

    @GetMapping
    public List<CompanyDetailDto> listCompanies() {
        return companyService.listCompanies();
    }

    @GetMapping("/{id}")
    public CompanyDetailDto getCompany(@PathVariable Long id) {
        return companyService.getCompany(id);
    }
}
