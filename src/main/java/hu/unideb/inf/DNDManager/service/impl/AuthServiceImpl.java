package hu.unideb.inf.DNDManager.service.impl;

import hu.unideb.inf.DNDManager.data.entity.UserEntity;
import hu.unideb.inf.DNDManager.data.repository.UserRepository;
import hu.unideb.inf.DNDManager.service.AuthenticationService;
import hu.unideb.inf.DNDManager.service.UserService;
import hu.unideb.inf.DNDManager.service.dto.UserCreateRequest;
import hu.unideb.inf.DNDManager.service.dto.UserLoginRequest;
import hu.unideb.inf.DNDManager.service.exeption.BadRequestException;
import hu.unideb.inf.DNDManager.service.exeption.ConflictException;
import hu.unideb.inf.DNDManager.service.mapper.UserMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional
public class AuthServiceImpl implements AuthenticationService{

    private final UserRepository userRepository;
    private final UserMapper userMapper;
    private final AuthenticationManager authenticationManager;
    private final PasswordEncoder passwordEncoder;
    private final TokenService tokenService;
    private final UserService userService;

    @Override
    public void register(UserCreateRequest request) {
        if (userRepository.existsByUsername(request.username())) {
            throw new ConflictException("Username is already in use");
        }
        if (request.email() != null && !request.email().isBlank()
                && userRepository.existsByEmail(request.email())) {
            throw new ConflictException("Email is already in use");
        }

        UserEntity user = userMapper.toEntity(request);
        user.setPassword(passwordEncoder.encode(user.getPassword()));
        user.setType("USER");
        userRepository.save(user);
    }

    @Override
    public String login(UserLoginRequest request) {
        Authentication auth = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        request.username(),
                        request.password()
                )
        );
        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(auth);
        SecurityContextHolder.setContext(context);

        UserDetails userDetails = userService.getUserDetailsService().loadUserByUsername(request.username());
        return tokenService.generateToken(userDetails);
    }
}
