package com.finance.collecting.entity;

import java.io.Serializable;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class InvoiceId implements Serializable {
    private String typeId;
    private Long invoiceId;
}
