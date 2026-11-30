package hu.unideb.inf.DNDManager.controller.error;

import hu.unideb.inf.DNDManager.service.exeption.BadRequestException;
import hu.unideb.inf.DNDManager.service.exeption.ConflictException;
import hu.unideb.inf.DNDManager.service.exeption.ResourceNotFoundException;
import hu.unideb.inf.DNDManager.service.exeption.UnchangeableException;
import jakarta.validation.ConstraintViolationException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.PessimisticLockingFailureException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.orm.ObjectOptimisticLockingFailureException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.validation.method.ParameterErrors;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.method.annotation.HandlerMethodValidationException;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

import java.net.URI;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

@Slf4j
@RestControllerAdvice
public class GlobalExeptionHandler extends ResponseEntityExceptionHandler {
    public record FieldViolation(String field, String message) {
    }

    @ExceptionHandler(ResourceNotFoundException.class)
    public ProblemDetail handleNotFound(ResourceNotFoundException exception) {
        return problem(HttpStatus.NOT_FOUND, "nem-talalhato", "Nem található", exception.getMessage());
    }

    @ExceptionHandler(ConflictException.class)
    public ProblemDetail handleConflict(ConflictException exception) {
        return problem(HttpStatus.CONFLICT, "utkozes", "Adatütközés", exception.getMessage());
    }

    @ExceptionHandler(BadRequestException.class)
    public ProblemDetail handleBadRequest(BadRequestException exception) {
        return problem(HttpStatus.BAD_REQUEST, "hibas-keres", "Hibás kérés", exception.getMessage());
    }

    @ExceptionHandler(UnchangeableException.class)
    public ProblemDetail handleUnchangeable(UnchangeableException exception) {
        return problem(HttpStatus.CONFLICT, "nem-modosithato", "A sablon nem módosítható", exception.getMessage());
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ProblemDetail handleIllegalArgument(IllegalArgumentException exception) {
        String msg = exception.getMessage() != null ? exception.getMessage() : "Érvénytelen kérés.";
        HttpStatus status = msg.toLowerCase().contains("not found")
                ? HttpStatus.NOT_FOUND
                : HttpStatus.BAD_REQUEST;
        return problem(status, status == HttpStatus.NOT_FOUND ? "nem-talalhato" : "hibas-keres",
                status.getReasonPhrase(), msg);
    }

    @ExceptionHandler(AuthenticationException.class)
    public ProblemDetail handleAuthentication(AuthenticationException exception) {
        return problem(HttpStatus.UNAUTHORIZED, "hitelesitesi-hiba", "Sikertelen hitelesítés",
                "Érvénytelen bejelentkezési adatok vagy hiányzó jogosultság.");
    }

    @ExceptionHandler({PessimisticLockingFailureException.class, ObjectOptimisticLockingFailureException.class})
    public ProblemDetail handleConcurrentChange(Exception exception) {
        return problem(HttpStatus.CONFLICT, "parhuzamos-modositas", "Párhuzamos módosítás",
                "Az adatot másik művelet módosítja. Próbálja újra a kérést.");
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ProblemDetail handleDatabaseConflict(DataIntegrityViolationException exception) {
        log.warn("Adatbázis-kényszer hiba: {}", exception.getMostSpecificCause().getMessage());
        return problem(HttpStatus.CONFLICT, "adatbazis-utkozes", "Adatütközés",
                "Az adatok ütköznek egy egyediségi vagy hivatkozási adatbázis-korlátozással.");
    }

    @ExceptionHandler(ConstraintViolationException.class)
    public ProblemDetail handleServiceValidation(ConstraintViolationException exception) {
        ProblemDetail detail = problem(HttpStatus.BAD_REQUEST, "validacios-hiba", "Érvénytelen kérés",
                "Egy vagy több paraméter értéke érvénytelen.");
        detail.setProperty("errors", exception.getConstraintViolations().stream()
                .map(v -> new FieldViolation(v.getPropertyPath().toString(), v.getMessage()))
                .sorted(Comparator.comparing(FieldViolation::field).thenComparing(FieldViolation::message))
                .toList());
        return detail;
    }

    @Override
    protected ResponseEntity<Object> handleMethodArgumentNotValid(MethodArgumentNotValidException exception,
                                                                  HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        ProblemDetail detail = problem(HttpStatus.BAD_REQUEST, "validacios-hiba", "Érvénytelen kérés",
                "Egy vagy több mező értéke érvénytelen.");
        detail.setProperty("errors", exception.getBindingResult().getFieldErrors().stream()
                .map(error -> new FieldViolation(error.getField(), error.getDefaultMessage()))
                .sorted(Comparator.comparing(FieldViolation::field).thenComparing(FieldViolation::message))
                .toList());
        return handleExceptionInternal(exception, detail, headers, status, request);
    }

    @Override
    protected ResponseEntity<Object> handleHandlerMethodValidationException(HandlerMethodValidationException exception,
                                                                            HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        if (exception.isForReturnValue()) {
            return handleExceptionInternal(exception, handleUnexpected(exception), headers, status, request);
        }
        List<FieldViolation> errors = new ArrayList<>();
        exception.getParameterValidationResults().forEach(result -> {
            if (result instanceof ParameterErrors parameterErrors) {
                parameterErrors.getFieldErrors().forEach(error ->
                        errors.add(new FieldViolation(error.getField(), error.getDefaultMessage())));
            } else {
                String name = result.getMethodParameter().getParameterName();
                result.getResolvableErrors().forEach(error -> errors.add(new FieldViolation(
                        name == null ? "parameter" : name, error.getDefaultMessage())));
            }
        });
        errors.sort(Comparator.comparing(FieldViolation::field).thenComparing(FieldViolation::message));
        ProblemDetail detail = problem(HttpStatus.BAD_REQUEST, "validacios-hiba", "Érvénytelen kérés",
                "Egy vagy több mező vagy paraméter értéke érvénytelen.");
        detail.setProperty("errors", errors);
        return handleExceptionInternal(exception, detail, headers, status, request);
    }

    @Override
    protected ResponseEntity<Object> handleHttpMessageNotReadable(HttpMessageNotReadableException exception,
                                                                  HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        ProblemDetail detail = problem(HttpStatus.BAD_REQUEST, "hibas-json", "Hibás kérés",
                "A kérés törzse hiányzik, hibás JSON-t, ismeretlen mezőt vagy érvénytelen adattípust tartalmaz.");
        return handleExceptionInternal(exception, detail, headers, status, request);
    }

    @Override
    protected ResponseEntity<Object> handleExceptionInternal(Exception exception, Object body,
                                                             HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        ProblemDetail detail = body instanceof ProblemDetail pd ? pd
                : createProblemDetail(exception, status, "A kérés feldolgozása sikertelen.", null, null, request);
        if (detail.getProperties() == null || !detail.getProperties().containsKey("errors")) {
            detail.setProperty("errors", List.of());
        }
        return super.handleExceptionInternal(exception, detail, headers, status, request);
    }

    @ExceptionHandler(Exception.class)
    public ProblemDetail handleUnexpected(Exception exception) {
        log.error("Nem várt hiba a kérés feldolgozása közben", exception);
        return problem(HttpStatus.INTERNAL_SERVER_ERROR, "belso-hiba", "Belső szerverhiba",
                "A kérés feldolgozása váratlan hiba miatt sikertelen.");
    }

    private ProblemDetail problem(HttpStatus status, String type, String title, String detail) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(status, detail);
        problem.setType(URI.create("urn:dndmanager:problem:" + type));
        problem.setTitle(title);
        problem.setProperty("errors", List.of());
        return problem;
    }
    @ExceptionHandler(AccessDeniedException.class)
    public ProblemDetail handleAccessDenied(AccessDeniedException exception) {
        return problem(
                HttpStatus.FORBIDDEN,
                "hozzaferes-megtagadva",
                "Hozzáférés megtagadva",
                exception.getMessage() != null ? exception.getMessage() : "Nincs jogosultsága a művelethez."
        );
    }
}
