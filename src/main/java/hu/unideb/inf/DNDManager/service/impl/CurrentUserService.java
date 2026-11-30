package hu.unideb.inf.DNDManager.service.impl;

import hu.unideb.inf.DNDManager.data.entity.UserEntity;
import hu.unideb.inf.DNDManager.data.repository.UserRepository;
import hu.unideb.inf.DNDManager.service.exeption.ResourceNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class CurrentUserService {
    private final UserRepository userRepository;

    public UserEntity getCurrentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || "anonymousUser".equals(auth.getPrincipal())) {
            throw new AccessDeniedException("Nincs bejelentkezett felhasználó.");
        }
        return userRepository.findByUsername(auth.getName())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
    }

    public boolean isAdmin(UserEntity user) {
        return user.getType() != null && user.getType().trim().equalsIgnoreCase("ADMIN");
    }

    public void checkOwnerOrAdmin(Long ownerId) {
        UserEntity currentUser = getCurrentUser();
        if (isAdmin(currentUser)) {
            return;
        }
        if (ownerId == null || !ownerId.equals(currentUser.getId())) {
            throw new AccessDeniedException("Csak a saját rekordodat törölheted.");
        }
    }

}
