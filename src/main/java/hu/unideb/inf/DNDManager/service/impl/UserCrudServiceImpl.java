package hu.unideb.inf.DNDManager.service.impl;


import hu.unideb.inf.DNDManager.data.entity.UserEntity;
import hu.unideb.inf.DNDManager.data.repository.UserRepository;
import hu.unideb.inf.DNDManager.service.UserCrudService;
import hu.unideb.inf.DNDManager.service.dto.UserCreateRequest;
import hu.unideb.inf.DNDManager.service.dto.UserResponse;
import hu.unideb.inf.DNDManager.service.dto.UserUpdateRequest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public class UserCrudServiceImpl implements UserCrudService {


    private final UserRepository userRepository;
    public UserCrudServiceImpl(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    private void uniqeTest(String username ,String email) {
        if (userRepository.existsByUsername(username)){
            throw new IllegalArgumentException("Username already exists" + username);
        }
        if (userRepository.existsByEmail(email)){
            throw new IllegalArgumentException("Email already exists" + email);
        }
    }


    @Override
    public UserResponse save(UserCreateRequest request) {
        uniqeTest(request.username(), request.email());
        return null;
    }

    @Override
    public UserResponse update(UserUpdateRequest request) {
        return null;
    }

    @Override
    public UserResponse findById(long id) {
        return null;
    }

    @Override
    public Page<UserResponse> findAll(String username, Pageable pageable) {
        return null;
    }

    @Override
    public void deleteById(long id) {

    }

    @Override
    public void deleteAll() {

    }
}
