package com.example.mywallet.controller;

import com.example.mywallet.model.User;
import com.example.mywallet.repository.UserRepository;
import com.example.mywallet.security.HashUtils;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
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

        // Hash the password with a generated salt
        String salt = HashUtils.generateSalt();
        user.setSalt(salt);
        user.setPassword(HashUtils.hashPassword(user.getPassword(), salt));
        
        User savedUser = userRepository.save(user);
        savedUser.setPassword(null); // Hide password in response
        return ResponseEntity.ok(savedUser);
    }

    @PostMapping("/login")
    public ResponseEntity<?> loginUser(@RequestBody Map<String, String> credentials, HttpServletRequest request) {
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
        boolean isMatch = false;

        if (user.getSalt() == null || user.getSalt().trim().isEmpty()) {
            // Legacy unsalted check
            String legacyHash = HashUtils.hashPasswordLegacy(password);
            if (user.getPassword().equals(legacyHash)) {
                isMatch = true;
                // Migrate user password to salted hash
                String newSalt = HashUtils.generateSalt();
                user.setSalt(newSalt);
                user.setPassword(HashUtils.hashPassword(password, newSalt));
                userRepository.save(user);
            }
        } else {
            String hashedInputPassword = HashUtils.hashPassword(password, user.getSalt());
            isMatch = user.getPassword().equals(hashedInputPassword);
        }

        if (!isMatch) {
            return ResponseEntity.badRequest().body("Incorrect password.");
        }

        // Set session
        HttpSession session = request.getSession(true);
        session.setAttribute("username", user.getUsername());

        user.setPassword(null); // Hide password in response
        return ResponseEntity.ok(user);
    }

    @GetMapping("/me")
    public ResponseEntity<?> getCurrentUser(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        if (session == null || session.getAttribute("username") == null) {
            return ResponseEntity.status(org.springframework.http.HttpStatus.UNAUTHORIZED).body("No active session");
        }
        
        String username = (String) session.getAttribute("username");
        Optional<User> userOpt = userRepository.findByUsername(username);
        if (userOpt.isPresent()) {
            User user = userOpt.get();
            user.setPassword(null); // Hide password in response
            return ResponseEntity.ok(user);
        } else {
            return ResponseEntity.status(org.springframework.http.HttpStatus.UNAUTHORIZED).body("User not found");
        }
    }

    @PostMapping("/logout")
    public ResponseEntity<?> logoutUser(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        if (session != null) {
            session.invalidate();
        }
        return ResponseEntity.ok().body(Map.of("message", "Logged out successfully"));
    }
}
