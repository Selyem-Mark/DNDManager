package hu.unideb.inf.DNDManager.service;


import hu.unideb.inf.DNDManager.service.dto.UserCreateRequest;
import hu.unideb.inf.DNDManager.service.dto.UserResponse;
import hu.unideb.inf.DNDManager.service.dto.UserUpdateRequest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface UserCrudService {
    UserResponse save(UserCreateRequest request);
    UserResponse update(UserUpdateRequest request);
    UserResponse findById(long id);
    Page<UserResponse> findAll(String username,Pageable pageable);
    void deleteById(long id);
    void deleteAll();
}
