package com.sgp.systemsgp.dto.institution;

import lombok.Builder;
import lombok.Value;

@Value
@Builder
public class InstitutionProfileResponse {
    Long id;
    String code;
    String name;
    String type;
    String support;
    String address;
    String phone;
    String email;
    String website;
    String province;
    String canton;
    String parish;
    String logoImageUrl;
}
