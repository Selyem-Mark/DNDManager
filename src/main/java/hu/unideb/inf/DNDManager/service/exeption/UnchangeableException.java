package hu.unideb.inf.DNDManager.service.exeption;

public class UnchangeableException extends RuntimeException {
    public UnchangeableException(String message) {
        super(message);
    }
}
