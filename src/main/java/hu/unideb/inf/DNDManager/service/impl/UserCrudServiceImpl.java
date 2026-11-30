package hu.unideb.inf.DNDManager.service.impl;

import hu.unideb.inf.DNDManager.data.entity.UserEntity;
import hu.unideb.inf.DNDManager.data.repository.UserRepository;
import hu.unideb.inf.DNDManager.service.UserCrudService;
import hu.unideb.inf.DNDManager.service.dto.UserCreateRequest;
import hu.unideb.inf.DNDManager.service.dto.UserResponse;
import hu.unideb.inf.DNDManager.service.dto.UserUpdateRequest;
import hu.unideb.inf.DNDManager.service.exeption.BadRequestException;
import hu.unideb.inf.DNDManager.service.exeption.ConflictException;
import hu.unideb.inf.DNDManager.service.exeption.ResourceNotFoundException;
import hu.unideb.inf.DNDManager.service.mapper.UserMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Set;


@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class UserCrudServiceImpl implements UserCrudService {

    private static final Set<String> canBeSorted = Set.of(
            "id",  "username", "email", "nem");
    private final UserRepository userRepository;
    private final UserMapper userMapper;

    private void uniqeTest(String username ,String email,Long id) {
        boolean emailFoglalt = id == null
                ? userRepository.existsByEmail(email) : userRepository.existsByEmailAndIdNot(email, id);
        if (email == null){
            emailFoglalt = false;
        }
        if (emailFoglalt) {
            throw new ConflictException("Email is already in use");
        }
        boolean nevFoglalt = id == null
                ? userRepository.existsByUsername(username)
                : userRepository.existsByUsernameAndIdNot(username, id);
        if (nevFoglalt) {
            throw new ConflictException("Username is already in use");
        }
    }

    private UserEntity findEntityById(Long id) {
        return userRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("User not found"));
    }


    @Override
    @Transactional
    public UserResponse save(UserCreateRequest request) {
        uniqeTest(request.username(), request.email(),null);
        UserEntity userEntity = userMapper.toEntity(request);
        return userMapper.toResponse(userRepository.saveAndFlush(userEntity));
    }

    @Override
    @Transactional
    public UserResponse update(Long id,UserUpdateRequest request) {
        UserEntity userEntity = findEntityById(id);
        uniqeTest(request.username(), request.email(),id);
        userMapper.updateEntity(request, userEntity);
        userRepository.flush();
        return userMapper.toResponse(userEntity);
    }

    @Override
    public UserResponse findById(Long id) {
        return userMapper.toResponse(userRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("User not found")));
    }

    @Override
    public Page<UserResponse> findAll(String username, Pageable pageable) {
        for (Sort.Order order : pageable.getSort()) {
            if (!canBeSorted.contains(order.getProperty())) {
                throw new BadRequestException("Sort property is not supported");
            }
        }
        Sort sort = pageable.getSort();
        if (sort.getOrderFor("id") == null) {
            sort = sort.and(Sort.by("id"));
        }
        Pageable limited = PageRequest.of(pageable.getPageNumber(), Math.min(pageable.getPageSize(), 100), sort);
        Page<UserEntity> entities = username == null || username.isBlank()?userRepository.findAll(limited):userRepository.findAllByUsernameContainingIgnoreCase(username, limited);
        return entities.map(userMapper::toResponse);
    }

    @Override
    @Transactional
    public void deleteById(Long id) {
        userRepository.delete(findEntityById(id));
    }

    @Override
    @Transactional
    public void deleteAll() {
        userRepository.deleteAll();
    }
}
