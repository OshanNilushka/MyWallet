package com.example.mywallet.controller;

import com.example.mywallet.model.User;
import com.example.mywallet.repository.UserRepository;
import com.example.mywallet.security.HashUtils;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/auth")
@CrossOrigin(origins = "*")
public class AuthController {

    @Autowired
    private UserRepository userRepository;

    @PostMapping("/register")
    public ResponseEntity<?> registerUser(@RequestBody User user) {
        if (user.getUsername() == null || user.getUsername().trim().isEmpty()) {
            return ResponseEntity.badRequest().body("Username cannot be empty.");
        }
        if (user.getEmail() == null || user.getEmail().trim().isEmpty()) {
            return ResponseEntity.badRequest().body("Email cannot be empty.");
        }
        if (user.getPassword() == null || user.getPassword().length() < 6) {
            return ResponseEntity.badRequest().body("Password must be at least 6 characters long.");
        }

        // Check if username already exists
        if (userRepository.findByUsername(user.getUsername()).isPresent()) {
            return ResponseEntity.badRequest().body("Username is already taken.");
        }

        // Check if email already exists
        if (userRepository.findByEmail(user.getEmail()).isPresent()) {
            return ResponseEntity.badRequest().body("Email is already registered.");
        }

        // Hash the password
        user.setPassword(HashUtils.hashPassword(user.getPassword()));
        
        User savedUser = userRepository.save(user);
        savedUser.setPassword(null); // Hide password in response
        return ResponseEntity.ok(savedUser);
    }

    @PostMapping("/login")
    public ResponseEntity<?> loginUser(@RequestBody Map<String, String> credentials) {
        String loginInput = credentials.get("username"); // Can be username or email
        String password = credentials.get("password");

        if (loginInput == null || loginInput.trim().isEmpty() || password == null || password.trim().isEmpty()) {
            return ResponseEntity.badRequest().body("Username/Email and Password are required.");
        }

        // Find user by username or email
        Optional<User> userOpt = userRepository.findByUsername(loginInput);
        if (userOpt.isEmpty()) {
            userOpt = userRepository.findByEmail(loginInput);
        }

        if (userOpt.isEmpty()) {
            return ResponseEntity.badRequest().body("Invalid Username or Email.");
        }

        User user = userOpt.get();
        String hashedInputPassword = HashUtils.hashPassword(password);

        if (!user.getPassword().equals(hashedInputPassword)) {
            return ResponseEntity.badRequest().body("Incorrect password.");
        }

        user.setPassword(null); // Hide password in response
        return ResponseEntity.ok(user);
    }
}
