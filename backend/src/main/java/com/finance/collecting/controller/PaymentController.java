package com.finance.collecting.controller;

import com.finance.collecting.dto.CreatePaymentRequest;
import com.finance.collecting.dto.PaymentDto;
import com.finance.collecting.service.PaymentService;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/payments")
@RequiredArgsConstructor
public class PaymentController {

    private final PaymentService paymentService;

    @GetMapping
    public List<PaymentDto> listPayments() {
        return paymentService.listPayments();
    }

    @PostMapping
    public PaymentDto recordPayment(@RequestBody CreatePaymentRequest request) {
        return paymentService.recordPayment(request);
    }
}
