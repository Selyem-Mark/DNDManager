package hu.unideb.inf.DNDManager.controller;

import hu.unideb.inf.DNDManager.service.CharacterClassCrudService;
import hu.unideb.inf.DNDManager.service.dto.CharacterClassCreateRequest;
import hu.unideb.inf.DNDManager.service.dto.CharacterClassResponse;
import hu.unideb.inf.DNDManager.service.dto.CharacterClassUpdateRequest;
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
@RequestMapping("/api/character-classes")
@RequiredArgsConstructor
public class CharacterClassCrudController {
    private final CharacterClassCrudService characterClassService;

    @PostMapping
    public ResponseEntity<CharacterClassResponse> save(@Valid @RequestBody CharacterClassCreateRequest request) {
        CharacterClassResponse response = characterClassService.save(request);
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{id}").buildAndExpand(response.id()).toUri();
        return ResponseEntity.created(location).body(response);
    }

    @GetMapping
    public Page<CharacterClassResponse> findAll(
            @RequestParam(required = false) @Size(max = 100) String name,
            @PageableDefault(size = 20, sort = "id") Pageable pageable) {
        return characterClassService.findAll(name, pageable);
    }

    @GetMapping("/{id}")
    public CharacterClassResponse findById(@PathVariable @Positive Long id) {
        return characterClassService.findById(id);
    }

    @PutMapping("/{id}")
    public CharacterClassResponse update(@PathVariable @Positive Long id,
                                         @Valid @RequestBody CharacterClassUpdateRequest request) {
        return characterClassService.update(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteById(@PathVariable @Positive Long id) {
        characterClassService.deleteById(id);
    }

    @DeleteMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteAll() {
        characterClassService.deleteAll();
    }
}
