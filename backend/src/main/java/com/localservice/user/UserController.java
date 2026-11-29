package com.localservice.user;

import com.localservice.common.ApiResponse;
import com.localservice.exception.ApiException;
import com.localservice.security.AuthDtos;
import com.localservice.security.AuthService;
import com.localservice.security.CustomUserDetails;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/users")
@RequiredArgsConstructor
public class UserController {

    private final UserRepository userRepository;
    private final AddressRepository addressRepository;
    private final PasswordEncoder passwordEncoder;

    @GetMapping("/profile")
    public ApiResponse<AuthDtos.UserSummary> getProfile(@AuthenticationPrincipal CustomUserDetails principal) {
        User u = userRepository.findById(principal.getId())
                .orElseThrow(() -> ApiException.notFound("User not found"));
        return ApiResponse.ok(AuthService.toSummary(u));
    }

    @PutMapping("/profile")
    @Transactional
    public ApiResponse<AuthDtos.UserSummary> updateProfile(@AuthenticationPrincipal CustomUserDetails principal,
                                                           @Valid @RequestBody UserDtos.UpdateProfileRequest req) {
        User u = userRepository.findById(principal.getId())
                .orElseThrow(() -> ApiException.notFound("User not found"));
        u.setFullName(req.getFullName().trim());
        u.setPhone(req.getPhone() != null ? req.getPhone().trim() : null);
        if (req.getAvatarUrl() != null) {
            u.setAvatarUrl(req.getAvatarUrl().trim());
        }
        return ApiResponse.ok("Profile updated", AuthService.toSummary(userRepository.save(u)));
    }

    @PostMapping("/change-password")
    @Transactional
    public ApiResponse<Void> changePassword(@AuthenticationPrincipal CustomUserDetails principal,
                                            @Valid @RequestBody UserDtos.ChangePasswordRequest req) {
        User u = userRepository.findById(principal.getId())
                .orElseThrow(() -> ApiException.notFound("User not found"));
        if (!passwordEncoder.matches(req.getCurrentPassword(), u.getPasswordHash())) {
            throw ApiException.badRequest("Current password is incorrect");
        }
        u.setPasswordHash(passwordEncoder.encode(req.getNewPassword()));
        userRepository.save(u);
        return ApiResponse.ok("Password updated successfully", null);
    }

    @GetMapping("/addresses")
    public ApiResponse<List<Map<String, Object>>> listAddresses(@AuthenticationPrincipal CustomUserDetails principal) {
        List<Map<String, Object>> list = addressRepository
                .findByUserIdOrderByIsDefaultDescCreatedAtDesc(principal.getId())
                .stream().map(this::toAddressDto).toList();
        return ApiResponse.ok(list);
    }

    @PostMapping("/addresses")
    @Transactional
    public ApiResponse<Map<String, Object>> addAddress(@AuthenticationPrincipal CustomUserDetails principal,
                                                       @Valid @RequestBody UserDtos.AddressRequest req) {
        User u = userRepository.findById(principal.getId())
                .orElseThrow(() -> ApiException.notFound("User not found"));
        if (req.isDefault()) {
            clearDefaultAddresses(u.getId());
        }
        Address addr = Address.builder()
                .user(u)
                .label(req.getLabel())
                .line1(req.getLine1())
                .line2(req.getLine2())
                .city(req.getCity())
                .state(req.getState())
                .postalCode(req.getPostalCode())
                .landmark(req.getLandmark())
                .isDefault(req.isDefault())
                .build();
        return ApiResponse.ok("Address saved", toAddressDto(addressRepository.save(addr)));
    }

    @PutMapping("/addresses/{id}")
    @Transactional
    public ApiResponse<Map<String, Object>> updateAddress(@PathVariable Long id,
                                                          @AuthenticationPrincipal CustomUserDetails principal,
                                                          @Valid @RequestBody UserDtos.AddressRequest req) {
        Address addr = addressRepository.findByIdAndUserId(id, principal.getId())
                .orElseThrow(() -> ApiException.notFound("Address not found"));
        if (req.isDefault()) {
            clearDefaultAddresses(principal.getId());
        }
        addr.setLabel(req.getLabel());
        addr.setLine1(req.getLine1());
        addr.setLine2(req.getLine2());
        addr.setCity(req.getCity());
        addr.setState(req.getState());
        addr.setPostalCode(req.getPostalCode());
        addr.setLandmark(req.getLandmark());
        addr.setDefault(req.isDefault());
        return ApiResponse.ok("Address updated", toAddressDto(addressRepository.save(addr)));
    }

    @DeleteMapping("/addresses/{id}")
    @Transactional
    public ApiResponse<Void> deleteAddress(@PathVariable Long id,
                                           @AuthenticationPrincipal CustomUserDetails principal) {
        Address addr = addressRepository.findByIdAndUserId(id, principal.getId())
                .orElseThrow(() -> ApiException.notFound("Address not found"));
        addressRepository.delete(addr);
        return ApiResponse.ok("Address removed", null);
    }

    private void clearDefaultAddresses(Long userId) {
        addressRepository.findByUserIdOrderByIsDefaultDescCreatedAtDesc(userId).forEach(a -> {
            if (a.isDefault()) {
                a.setDefault(false);
                addressRepository.save(a);
            }
        });
    }

    private Map<String, Object> toAddressDto(Address a) {
        return Map.of(
                "id", a.getId(),
                "label", a.getLabel(),
                "line1", a.getLine1(),
                "line2", a.getLine2() != null ? a.getLine2() : "",
                "city", a.getCity(),
                "state", a.getState(),
                "postalCode", a.getPostalCode(),
                "landmark", a.getLandmark() != null ? a.getLandmark() : "",
                "isDefault", a.isDefault(),
                "formatted", a.formatFull()
        );
    }
}
