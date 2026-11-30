package hu.unideb.inf.DNDManager.service;

import hu.unideb.inf.DNDManager.service.dto.UserCreateRequest;
import hu.unideb.inf.DNDManager.service.dto.UserLoginRequest;

public interface AuthenticationService {
    public void register(UserCreateRequest request);
    public String login(UserLoginRequest request);
}
