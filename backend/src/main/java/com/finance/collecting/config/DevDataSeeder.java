package com.finance.collecting.config;

import com.finance.collecting.entity.*;
import com.finance.collecting.repository.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Seeds demo users and fictional Indonesian receivables data when the database is empty.
 */
@Component
@RequiredArgsConstructor
public class DevDataSeeder implements CommandLineRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final CompanyRepository companyRepository;
    private final CompanyBranchRepository branchRepository;
    private final CompanyContactRepository contactRepository;
    private final InvoiceRepository invoiceRepository;
    private final PaymentRepository paymentRepository;
    private final PaymentAllocationRepository allocationRepository;
    private final ActivityLogRepository activityLogRepository;

    @Override
    @Transactional
    public void run(String... args) {
        User adminUser = ensureUser("admin", "Admin Finance", "demo123", "admin");
        User demoUser = ensureUser("demo", "Dina Pratama", "demo123", "collector");

        if (companyRepository.count() > 0) {
            return;
        }

        // 1. Fictional Companies
        Company comp1 = saveCompany("PT Nusantara Tech", "01.234.567.8-011.000", "500000000", "poor");
        Company comp2 = saveCompany("CV Maju Jaya", "02.876.543.2-402.000", "300000000", "fair");
        Company comp3 = saveCompany("PT Sinar Abadi", "03.456.789.1-054.000", "800000000", "excellent");
        Company comp4 = saveCompany("PT Karya Mandiri", "04.111.222.3-019.000", "250000000", "good");

        // 2. Branches
        CompanyBranch br1a = saveBranch(comp1.getId(), "Jakarta HQ (Sunter)", "Jl. Yos Sudarso Kav. 88, Jakarta Utara", true);
        CompanyBranch br1b = saveBranch(comp1.getId(), "Surabaya Branch", "Jl. Margomulyo No. 42, Surabaya", false);
        CompanyBranch br2a = saveBranch(comp2.getId(), "Bekasi Plant", "Kawasan Industri Jababeka Blok C-12, Bekasi", true);
        CompanyBranch br3a = saveBranch(comp3.getId(), "Tangerang Warehouse", "Jl. Daan Mogot Km 19, Tangerang", true);
        CompanyBranch br3b = saveBranch(comp3.getId(), "Bandung Depot", "Jl. Soekarno Hatta No. 310, Bandung", false);
        CompanyBranch br4a = saveBranch(comp4.getId(), "Semarang Office", "Jl. Pemuda No. 105, Semarang", true);

        // 3. Contacts
        CompanyContact ct1a = saveContact(comp1.getId(), br1a.getId(), "Budi Santoso (Procurement)", "budi@nusantaratech.co.id", "6281234567890", true);
        CompanyContact ct1b = saveContact(comp1.getId(), br1b.getId(), "Sinta Wijaya (Ops Surabaya)", "sinta@nusantaratech.co.id", "6281299887766", false);
        CompanyContact ct2a = saveContact(comp2.getId(), br2a.getId(), "Hendra Gunawan (Finance)", "hendra@majujaya.id", "6281355443322", true);
        CompanyContact ct2b = saveContact(comp2.getId(), br2a.getId(), "Rina Marlina (Purchasing)", "rina@majujaya.id", "6281377665544", false);
        CompanyContact ct3a = saveContact(comp3.getId(), br3a.getId(), "Kevin Pratama (AP Manager)", "kevin@sinarabadi.co.id", "6281122334455", true);
        CompanyContact ct4a = saveContact(comp4.getId(), br4a.getId(), "Dian Kusuma (Purchasing)", "dian@karyamandiri.co.id", "6281566778899", true);

        // 4. Invoices
        invoiceRepository.saveAll(List.of(
                buildInvoice("SI", 101L, "INV-2026-0812", "2026-08-15", 30, comp1, ct1a, br1a,
                        "Marketing 1 (Andi)", "185000000", "135000000", "active", "010.002-26.44551101",
                        "2026-08-15", "2026-09-14", "04", "2026-12-14"),
                buildInvoice("SI", 102L, "INV-2026-0944", "2026-09-10", 30, comp1, ct1b, br1b,
                        "Marketing 2 (Bela)", "95000000", "95000000", "active", "010.002-26.44551980",
                        "2026-09-10", "2026-10-10", "04", "2026-12-18"),
                buildInvoice("SI", 103L, "INV-2026-1018", "2026-10-05", 30, comp2, ct2a, br2a,
                        "Marketing 1 (Andi)", "120000000", "80000000", "active", "010.002-26.44552310",
                        "2026-10-05", "2026-11-04", "04", "2026-12-14"),
                buildInvoice("SI", 104L, "INV-2026-1105", "2026-10-28", 30, comp2, ct2b, br2a,
                        "Marketing 3 (Chandra)", "64000000", "64000000", "active", "010.002-26.44552904",
                        "2026-10-28", "2026-11-27", "06", "2026-12-16"),
                buildInvoice("SI", 105L, "INV-2026-1142", "2026-11-09", 30, comp4, ct4a, br4a,
                        "Marketing 4 (Dewi)", "78000000", "78000000", "active", "010.002-26.44553120",
                        "2026-11-09", "2026-12-09", "02", "2026-12-16"),
                buildInvoice("SI", 106L, "INV-2026-1188", "2026-11-25", 30, comp3, ct3a, br3a,
                        "Marketing 2 (Bela)", "145000000", "145000000", "active", "010.002-26.44553512",
                        "2026-11-25", "2026-12-25", "01", "2026-11-26"),
                buildInvoice("SI", 107L, "INV-2026-1201", "2026-12-10", 30, comp3, ct3a, br3b,
                        "Marketing 2 (Bela)", "82000000", "82000000", "non_active", null,
                        null, "2027-01-09", "01", null),
                buildInvoice("SI", 108L, "INV-2026-1204", "2026-12-12", 30, comp4, ct4a, br4a,
                        "Marketing 4 (Dewi)", "45000000", "45000000", "non_active", null,
                        null, "2027-01-11", "01", null),
                buildInvoice("SI", 109L, "INV-2026-1090", "2026-10-15", 30, comp3, ct3a, br3a,
                        "Marketing 2 (Bela)", "110000000", "0", "active", "010.002-26.44552700",
                        "2026-10-15", "2026-11-14", "09", "2026-12-03")
        ));

        String adminId = String.valueOf(adminUser.getId());
        String adminName = adminUser.getFullName();
        String demoId = String.valueOf(demoUser.getId());
        String demoName = demoUser.getFullName();

        // 5. Payments & Allocations
        Payment pay1 = savePayment("PAY-2026-0412", "2026-12-03", comp3.getId(), "110000000",
                "Bank Transfer (BCA)", "TRF-BCA-889120", "bca_transfer_sinarabadi.pdf", demoId, demoName);
        saveAllocation(pay1.getId(), "SI", 109L, "110000000");

        Payment pay2 = savePayment("PAY-2026-0415", "2026-12-07", comp1.getId(), "50000000",
                "Bank Transfer (Mandiri)", "TRF-MDR-331044", "dp_nusantaratech_dec07.jpg", demoId, demoName);
        saveAllocation(pay2.getId(), "SI", 101L, "50000000");

        Payment pay3 = savePayment("PAY-2026-0418", "2026-12-10", comp2.getId(), "40000000",
                "Giro", "GIRO-990211", "giro_majujaya.png", adminId, adminName);
        saveAllocation(pay3.getId(), "SI", 103L, "40000000");

        // 6. Activity Logs
        activityLogRepository.saveAll(List.of(
                buildLog("SI", 101L, comp1.getId(), demoId, demoName, "2", "04", "2026-12-14",
                        "Budi confirmed transfer batch scheduled for today afternoon.", LocalDateTime.of(2026, 12, 14, 9, 15)),
                buildLog("SI", 103L, comp2.getId(), adminId, adminName, "8", "08", "2026-12-14",
                        "Recorded DP Rp 40.000.000 via Giro (PAY-2026-0418). Remaining Rp 80.000.000.", LocalDateTime.of(2026, 12, 10, 15, 40)),
                buildLog("SI", 104L, comp2.getId(), demoId, demoName, "1", "06", "2026-12-16",
                        "Rina reported 2 sensor units damaged on DO-1099. Marked Disputed pending replacement.", LocalDateTime.of(2026, 12, 8, 11, 20)),
                buildLog("SI", 101L, comp1.getId(), demoId, demoName, "8", "08", "2026-12-07",
                        "Recorded Down Payment Rp 50.000.000 (PAY-2026-0415).", LocalDateTime.of(2026, 12, 7, 14, 5)),
                buildLog("SI", 109L, comp3.getId(), demoId, demoName, "8", "09", "2026-12-03",
                        "Full settlement Rp 110.000.000 received via BCA.", LocalDateTime.of(2026, 12, 3, 10, 30)),
                buildLog("SI", 106L, comp3.getId(), adminId, adminName, "8", "01", "2026-11-26",
                        "Activated Faktur Pajak 010.002-26.44553512. Payment clock started.", LocalDateTime.of(2026, 11, 26, 9, 0))
        ));
    }

    private User ensureUser(String username, String fullName, String rawPassword, String role) {
        return userRepository.findByUsername(username)
                .map(existing -> {
                    if (!role.equals(existing.getRole())) {
                        existing.setRole(role);
                        return userRepository.save(existing);
                    }
                    return existing;
                })
                .orElseGet(() -> {
                    User user = new User();
                    user.setUsername(username);
                    user.setFullName(fullName);
                    user.setPasswordHash(passwordEncoder.encode(rawPassword));
                    user.setRole(role);
                    user.setCreatedAt(LocalDateTime.now());
                    return userRepository.save(user);
                });
    }

    private Company saveCompany(String name, String npwp, String creditLimit, String score) {
        Company c = new Company();
        c.setName(name);
        c.setNpwp(npwp);
        c.setCreditLimit(new BigDecimal(creditLimit));
        c.setPaymentScore(score);
        return companyRepository.save(c);
    }

    private CompanyBranch saveBranch(Long companyId, String branchName, String address, boolean primary) {
        CompanyBranch b = new CompanyBranch();
        b.setCompanyId(companyId);
        b.setBranchName(branchName);
        b.setFullAddress(address);
        b.setIsPrimary(primary);
        return branchRepository.save(b);
    }

    private CompanyContact saveContact(Long companyId, Long branchId, String name, String email, String wa, boolean primary) {
        CompanyContact ct = new CompanyContact();
        ct.setCompanyId(companyId);
        ct.setCompanyBranchId(branchId);
        ct.setName(name);
        ct.setEmail(email);
        ct.setWhatsappNumber(wa);
        ct.setIsPrimary(primary);
        return contactRepository.save(ct);
    }

    private Invoice buildInvoice(
            String typeId, Long invoiceId, String invoiceNo, String invoiceDate, int topDays,
            Company comp, CompanyContact contact, CompanyBranch branch, String marketingName,
            String grandPrice, String remainingBalance, String taxStatus, String taxInvoiceNo,
            String taxActivatedDate, String dueDate, String collectionStatusId, String actionDate
    ) {
        Invoice inv = new Invoice();
        inv.setTypeId(typeId);
        inv.setInvoiceId(invoiceId);
        inv.setInvoiceNo(invoiceNo);
        inv.setInvoiceDate(LocalDate.parse(invoiceDate));
        inv.setTermOfPaymentValue(topDays);
        inv.setCustomerName(comp.getName());
        inv.setGrandPrice(new BigDecimal(grandPrice));
        inv.setDownPayment(BigDecimal.ZERO);
        inv.setRemainingBalance(new BigDecimal(remainingBalance));
        inv.setMarketingName(marketingName);
        inv.setCompanyId(comp.getId());
        inv.setCompanyContactId(contact.getId());
        inv.setCompanyBranchId(branch.getId());
        inv.setTaxStatus(taxStatus);
        inv.setTaxInvoiceNo(taxInvoiceNo);
        inv.setTaxActivatedDate(taxActivatedDate != null ? LocalDate.parse(taxActivatedDate) : null);
        inv.setDueDate(dueDate != null ? LocalDate.parse(dueDate) : null);
        inv.setCollectionStatusId(collectionStatusId);
        inv.setActionDate(actionDate != null ? LocalDate.parse(actionDate) : null);
        return inv;
    }

    private Payment savePayment(
            String paymentNo, String date, Long companyId, String totalAmount,
            String method, String refNo, String proofUrl, String userId, String userName
    ) {
        Payment p = new Payment();
        p.setPaymentNo(paymentNo);
        p.setPaymentDate(LocalDate.parse(date));
        p.setCompanyId(companyId);
        p.setTotalAmount(new BigDecimal(totalAmount));
        p.setPaymentMethod(method);
        p.setReferenceNo(refNo);
        p.setProofUrl(proofUrl);
        p.setCreatedByUserId(userId);
        p.setCreatedByName(userName);
        p.setCreatedAt(LocalDateTime.now());
        return paymentRepository.save(p);
    }

    private void saveAllocation(Long paymentId, String typeId, Long invoiceId, String amount) {
        PaymentAllocation a = new PaymentAllocation();
        a.setPaymentId(paymentId);
        a.setInvoiceTypeId(typeId);
        a.setInvoiceId(invoiceId);
        a.setAllocatedAmount(new BigDecimal(amount));
        allocationRepository.save(a);
    }

    private ActivityLog buildLog(
            String typeId, Long invoiceId, Long companyId, String userId, String userName,
            String callStatusId, String collStatusId, String actionDate, String note, LocalDateTime createdAt
    ) {
        ActivityLog l = new ActivityLog();
        l.setInvoiceTypeId(typeId);
        l.setInvoiceId(invoiceId);
        l.setCompanyId(companyId);
        l.setUserId(userId);
        l.setUserName(userName);
        l.setCallStatusId(callStatusId);
        l.setCollectionStatusId(collStatusId);
        l.setActionDate(actionDate != null ? LocalDate.parse(actionDate) : null);
        l.setNote(note);
        l.setCreatedAt(createdAt);
        return l;
    }
}
