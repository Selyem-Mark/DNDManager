package hu.unideb.inf.DNDManager.controller;


import hu.unideb.inf.DNDManager.data.entity.UserEntity;
import hu.unideb.inf.DNDManager.data.repository.UserRepository;
import hu.unideb.inf.DNDManager.service.UserCrudService;
import hu.unideb.inf.DNDManager.service.dto.UserCreateRequest;
import hu.unideb.inf.DNDManager.service.dto.UserResponse;
import hu.unideb.inf.DNDManager.service.dto.UserUpdateRequest;
import hu.unideb.inf.DNDManager.service.impl.CurrentUserService;
import hu.unideb.inf.DNDManager.service.mapper.UserMapper;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.net.URI;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserCrudController {
    private final UserCrudService userService;
    private final CurrentUserService currentUserService;
    private final UserMapper userMapper;

    @PostMapping
    public ResponseEntity<UserResponse> save(@Valid @RequestBody UserCreateRequest request) {
        UserResponse response = userService.save(request);
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{id}").buildAndExpand(response.id()).toUri();
        return ResponseEntity.created(location).body(response);
    }
    @GetMapping("/me")
    public ResponseEntity<UserResponse> getCurrentUser() {
        UserEntity currentUser = currentUserService.getCurrentUser();
        return ResponseEntity.ok(userMapper.toResponse(currentUser));
    }

    @GetMapping
    public Page<UserResponse> findAll(
            @RequestParam(required = false) @Size(max = 100) String username,
            @PageableDefault(size = 20, sort = "id") Pageable pageable) {
        return userService.findAll(username, pageable);
    }

    @GetMapping("/{id}")
    public UserResponse findById(@PathVariable @Positive Long id) {
        return userService.findById(id);
    }

    @PutMapping("/{id}")
    public UserResponse update(@PathVariable @Positive Long id,
                               @Valid @RequestBody UserUpdateRequest request) {
        return userService.update(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteById(@PathVariable @Positive Long id) {
        userService.deleteById(id);
    }

    @DeleteMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteAll() {
        userService.deleteAll();
    }
}
