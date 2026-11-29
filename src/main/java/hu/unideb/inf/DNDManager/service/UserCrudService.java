package hu.unideb.inf.DNDManager.service;


import hu.unideb.inf.DNDManager.service.dto.UserCreateRequest;
import hu.unideb.inf.DNDManager.service.dto.UserResponse;
import hu.unideb.inf.DNDManager.service.dto.UserUpdateRequest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface UserCrudService {
    UserResponse save(UserCreateRequest request,Long id);
    UserResponse update(Long id,UserUpdateRequest request);
    UserResponse findById(Long id);
    Page<UserResponse> findAll(String username,Pageable pageable);
    void deleteById(Long id);
    void deleteAll();
}
