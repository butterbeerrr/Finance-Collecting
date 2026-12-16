package com.finance.collecting;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.finance.collecting.dto.*;
import com.finance.collecting.entity.InvoiceId;
import com.finance.collecting.service.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class CollectingIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private InvoiceService invoiceService;

    @Autowired
    private CompanyService companyService;

    @Autowired
    private PaymentService paymentService;

    @Autowired
    private ActivityLogService activityLogService;

    @Test
    void devDataSeederPopulatesCompaniesInvoicesPaymentsAndLogs() {
        List<CompanyDetailDto> companies = companyService.listCompanies();
        List<InvoiceDto> invoices = invoiceService.listInvoices();
        List<PaymentDto> payments = paymentService.listPayments();
        List<ActivityLogDto> logs = activityLogService.listLogs(null, null);

        assertThat(companies).hasSize(4);
        assertThat(companies).extracting(CompanyDetailDto::getName)
                .contains("PT Nusantara Tech", "CV Maju Jaya", "PT Sinar Abadi", "PT Karya Mandiri");
        assertThat(invoices).hasSize(9);
        assertThat(payments).hasSize(3);
        assertThat(logs).hasSize(6);
    }

    @Test
    void activateTaxStartsPaymentClockAndMarksActive() {
        TaxActivationRequest req = new TaxActivationRequest();
        req.setInvoices(List.of(new InvoiceId("SI", 107L)));
        req.setTaxActivatedDate(LocalDate.of(2026, 12, 14));
        req.setTaxInvoiceNo("010.002-26.44559001");
        req.setUserId("1");
        req.setUserName("Admin Finance");

        List<InvoiceDto> activated = invoiceService.activateTax(req);
        assertThat(activated).hasSize(1);
        InvoiceDto dto = activated.get(0);
        assertThat(dto.getTaxStatus()).isEqualTo("active");
        assertThat(dto.getTaxInvoiceNo()).isEqualTo("010.002-26.44559001");
        assertThat(dto.getDueDate()).isEqualTo(LocalDate.of(2027, 1, 13));
    }

    @Test
    void recordMultiInvoicePaymentUpdatesRemainingBalancesAndStatuses() {
        InvoiceDto inv101 = invoiceService.getInvoice("SI", 101L);
        InvoiceDto inv102 = invoiceService.getInvoice("SI", 102L);
        Long companyId = inv101.getCompanyId();

        CreatePaymentRequest.AllocationItem alloc1 = new CreatePaymentRequest.AllocationItem();
        alloc1.setTypeId("SI");
        alloc1.setInvoiceId(101L);
        alloc1.setAllocatedAmount(new BigDecimal("135000000"));

        CreatePaymentRequest.AllocationItem alloc2 = new CreatePaymentRequest.AllocationItem();
        alloc2.setTypeId("SI");
        alloc2.setInvoiceId(102L);
        alloc2.setAllocatedAmount(new BigDecimal("25000000"));

        CreatePaymentRequest payReq = new CreatePaymentRequest();
        payReq.setCompanyId(companyId);
        payReq.setPaymentDate(LocalDate.of(2026, 12, 15));
        payReq.setTotalAmount(new BigDecimal("160000000"));
        payReq.setPaymentMethod("Bank Transfer (BCA)");
        payReq.setReferenceNo("TRF-TEST-001");
        payReq.setCreatedByUserId("1");
        payReq.setCreatedByName("Admin Finance");
        payReq.setAllocations(List.of(alloc1, alloc2));

        PaymentDto saved = paymentService.recordPayment(payReq);
        assertThat(saved.getAllocations()).hasSize(2);

        InvoiceDto updated101 = invoiceService.getInvoice("SI", 101L);
        InvoiceDto updated102 = invoiceService.getInvoice("SI", 102L);

        assertThat(updated101.getRemainingBalance()).isEqualByComparingTo("0");
        assertThat(updated101.getCollectionStatusId()).isEqualTo("09");
        assertThat(updated101.getPaymentStatus()).isEqualTo("paid");

        assertThat(updated102.getRemainingBalance()).isEqualByComparingTo(inv102.getRemainingBalance().subtract(new BigDecimal("25000000")));
        assertThat(updated102.getCollectionStatusId()).isEqualTo("08");
        assertThat(updated102.getPaymentStatus()).isEqualTo("partially_paid");
    }

    @Test
    void createActivityLogUpdatesCollectionStatusAndActionDate() {
        CreateActivityLogRequest logReq = new CreateActivityLogRequest();
        logReq.setInvoiceTypeId("SI");
        logReq.setInvoiceId(105L);
        logReq.setCallStatusId("2");
        logReq.setCollectionStatusId("04");
        logReq.setActionDate(LocalDate.of(2026, 12, 20));
        logReq.setNote("Customer promised to pay next week.");
        logReq.setUserId("1");
        logReq.setUserName("Admin Finance");

        ActivityLogDto saved = activityLogService.createLog(logReq);
        assertThat(saved.getNote()).isEqualTo("Customer promised to pay next week.");

        InvoiceDto updated = invoiceService.getInvoice("SI", 105L);
        assertThat(updated.getCollectionStatusId()).isEqualTo("04");
        assertThat(updated.getPromiseToPayDate()).isEqualTo(LocalDate.of(2026, 12, 20));
    }

    @Test
    void unauthenticatedRequestsToProtectedEndpointsReturnUnauthorized() throws Exception {
        mockMvc.perform(get("/api/invoices"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/auth/me"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void loginWithInvalidPasswordReturnsUnauthorized() throws Exception {
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "username", "admin",
                                "password", "wrongpass"
                        ))))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void loginAndAuthenticatedEndpointsUseLoggedInUserDetails() throws Exception {
        MvcResult loginResult = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "username", "admin",
                                "password", "demo123"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.username").value("admin"))
                .andExpect(jsonPath("$.full_name").value("Admin Finance"))
                .andExpect(jsonPath("$.role").value("admin"))
                .andReturn();

        JsonNode loginJson = objectMapper.readTree(loginResult.getResponse().getContentAsString());
        String token = loginJson.get("token").asText();
        String expectedUserId = loginJson.get("id").asText();

        mockMvc.perform(get("/api/auth/me")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value("admin"))
                .andExpect(jsonPath("$.full_name").value("Admin Finance"))
                .andExpect(jsonPath("$.role").value("admin"));

        mockMvc.perform(get("/api/invoices")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(9));

        mockMvc.perform(post("/api/activity-logs")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "invoiceTypeId", "SI",
                                "invoiceId", 105,
                                "callStatusId", "1",
                                "collectionStatusId", "02",
                                "actionDate", "2026-12-18",
                                "note", "Follow-up call completed via JWT auth."
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.userId").value(expectedUserId))
                .andExpect(jsonPath("$.userName").value("Admin Finance"));

        InvoiceDto inv101 = invoiceService.getInvoice("SI", 101L);
        mockMvc.perform(post("/api/payments")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "companyId", inv101.getCompanyId(),
                                "paymentDate", "2026-12-16",
                                "totalAmount", 15000000,
                                "paymentMethod", "Bank Transfer (BCA)",
                                "referenceNo", "TRF-JWT-001",
                                "allocations", List.of(Map.of(
                                        "typeId", "SI",
                                        "invoiceId", 101,
                                        "allocatedAmount", 15000000
                                ))
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.createdByUserId").value(expectedUserId))
                .andExpect(jsonPath("$.createdByName").value("Admin Finance"));
    }

    @Test
    void onlyAdminCanActivateEditTaxAndWriteOff() throws Exception {
        String collectorToken = loginAndGetToken("demo", "demo123", "collector");
        String adminToken = loginAndGetToken("admin", "demo123", "admin");

        // Collector can still view invoices & tax screen data
        mockMvc.perform(get("/api/invoices")
                        .header("Authorization", "Bearer " + collectorToken))
                .andExpect(status().isOk());

        // Collector can log normal collection follow-ups
        mockMvc.perform(post("/api/activity-logs")
                        .header("Authorization", "Bearer " + collectorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "invoiceTypeId", "SI",
                                "invoiceId", 105,
                                "callStatusId", "2",
                                "collectionStatusId", "02",
                                "actionDate", "2026-12-19",
                                "note", "Collector follow-up note."
                        ))))
                .andExpect(status().isOk());

        // Collector is forbidden from activating tax, editing tax, or writing off
        mockMvc.perform(post("/api/invoices/tax/activate")
                        .header("Authorization", "Bearer " + collectorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "invoices", List.of(Map.of("typeId", "SI", "invoiceId", 107)),
                                "taxActivatedDate", "2026-12-16",
                                "taxInvoiceNo", "010.002-26.44559001"
                        ))))
                .andExpect(status().isForbidden());

        mockMvc.perform(put("/api/invoices/SI/106/tax")
                        .header("Authorization", "Bearer " + collectorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "taxActivatedDate", "2026-12-16",
                                "taxInvoiceNo", "010.002-26.44559002"
                        ))))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/activity-logs")
                        .header("Authorization", "Bearer " + collectorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "invoiceTypeId", "SI",
                                "invoiceId", 105,
                                "callStatusId", "8",
                                "collectionStatusId", "11",
                                "actionDate", "2026-12-16",
                                "note", "Attempting write-off as collector"
                        ))))
                .andExpect(status().isForbidden());

        // Admin can activate tax, edit tax, and write off
        mockMvc.perform(post("/api/invoices/tax/activate")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "invoices", List.of(Map.of("typeId", "SI", "invoiceId", 107)),
                                "taxActivatedDate", "2026-12-16",
                                "taxInvoiceNo", "010.002-26.44559001"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].taxStatus").value("active"));

        mockMvc.perform(put("/api/invoices/SI/106/tax")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "taxActivatedDate", "2026-12-16",
                                "taxInvoiceNo", "010.002-26.44559002"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.taxInvoiceNo").value("010.002-26.44559002"));

        mockMvc.perform(post("/api/activity-logs")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "invoiceTypeId", "SI",
                                "invoiceId", 105,
                                "callStatusId", "8",
                                "collectionStatusId", "11",
                                "actionDate", "2026-12-16",
                                "note", "Admin approved write-off"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.collectionStatusId").value("11"));
    }

    private String loginAndGetToken(String username, String password, String expectedRole) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "username", username,
                                "password", password
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value(expectedRole))
                .andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString()).get("token").asText();
    }
}
