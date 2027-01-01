package com.personalfinance.sharing.service;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.HashSet;
import java.util.Set;

import org.junit.jupiter.api.Test;

class InviteCodesTest {

    @Test
    void generatedCodesAreTenCharactersOfTheAlphabetAndRoundTrip() {
        Set<String> seen = new HashSet<>();
        for (int i = 0; i < 200; i++) {
            String code = InviteCodes.generate();
            assertThat(code).hasSize(10).matches("[0-9A-HJKMNP-TV-Z]+");
            assertThat(InviteCodes.normalize(InviteCodes.display(code))).isEqualTo(code);
            seen.add(code);
        }
        assertThat(seen).hasSize(200);
    }

    @Test
    void typedCodesForgiveCaseDashesSpacesAndLookAlikes() {
        assertThat(InviteCodes.normalize(" 7k2qf-m9xrt ")).isEqualTo("7K2QFM9XRT");
        assertThat(InviteCodes.normalize("0ILQF-M9XRT")).isEqualTo("011QFM9XRT");
        assertThat(InviteCodes.normalize("oOQQF M9XRT")).isEqualTo("00QQFM9XRT");
    }

    @Test
    void anythingElseIsNotACode() {
        assertThat(InviteCodes.normalize(null)).isEmpty();
        assertThat(InviteCodes.normalize("")).isEmpty();
        assertThat(InviteCodes.normalize("7K2QF-M9XR")).isEmpty();
        assertThat(InviteCodes.normalize("7K2QF-M9XRTT")).isEmpty();
        assertThat(InviteCodes.normalize("7K2QF-M9XRU")).isEmpty();
    }
}
