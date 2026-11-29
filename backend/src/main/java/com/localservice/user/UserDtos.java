package com.localservice.user;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

public class UserDtos {

    @Data
    public static class UpdateProfileRequest {
        @NotBlank @Size(min = 2, max = 120)
        private String fullName;

        @Size(max = 20)
        private String phone;

        @Size(max = 500)
        private String avatarUrl;
    }

    @Data
    public static class ChangePasswordRequest {
        @NotBlank
        private String currentPassword;

        @NotBlank @Size(min = 8, max = 72)
        private String newPassword;
    }

    @Data
    public static class AddressRequest {
        @NotBlank @Size(max = 50)
        private String label = "Home";

        @NotBlank @Size(max = 255)
        private String line1;

        @Size(max = 255)
        private String line2;

        @NotBlank @Size(max = 100)
        private String city;

        @NotBlank @Size(max = 100)
        private String state;

        @NotBlank @Size(max = 20)
        private String postalCode;

        @Size(max = 200)
        private String landmark;

        private boolean isDefault;
    }
}
