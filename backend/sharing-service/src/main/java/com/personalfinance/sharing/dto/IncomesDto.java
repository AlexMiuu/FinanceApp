package com.personalfinance.sharing.dto;

/** D6: partners see each other's monthly income total (docs/shared-design.md Q1), nothing finer. */
public record IncomesDto(IncomeDto mine, PersonDto partner, IncomeDto partnerIncome) {
}
