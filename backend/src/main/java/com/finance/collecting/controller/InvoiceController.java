package com.finance.collecting.controller;

import com.finance.collecting.dto.DisputeToggleRequest;
import com.finance.collecting.dto.InvoiceDto;
import com.finance.collecting.dto.TaxActivationRequest;
import com.finance.collecting.dto.TaxEditRequest;
import com.finance.collecting.service.InvoiceService;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/invoices")
@RequiredArgsConstructor
public class InvoiceController {

    private final InvoiceService invoiceService;

    @GetMapping
    public List<InvoiceDto> listInvoices() {
        return invoiceService.listInvoices();
    }

    @GetMapping("/{typeId}/{invoiceId}")
    public InvoiceDto getInvoice(@PathVariable String typeId, @PathVariable Long invoiceId) {
        return invoiceService.getInvoice(typeId, invoiceId);
    }

    @PostMapping("/tax/activate")
    public List<InvoiceDto> activateTax(@RequestBody TaxActivationRequest request) {
        return invoiceService.activateTax(request);
    }

    @PutMapping("/{typeId}/{invoiceId}/tax")
    public InvoiceDto editTax(
            @PathVariable String typeId,
            @PathVariable Long invoiceId,
            @RequestBody TaxEditRequest request
    ) {
        return invoiceService.editTax(typeId, invoiceId, request);
    }

    @PostMapping("/{typeId}/{invoiceId}/dispute-toggle")
    public InvoiceDto toggleDispute(
            @PathVariable String typeId,
            @PathVariable Long invoiceId,
            @RequestBody(required = false) DisputeToggleRequest request
    ) {
        return invoiceService.toggleDispute(typeId, invoiceId, request);
    }
}
