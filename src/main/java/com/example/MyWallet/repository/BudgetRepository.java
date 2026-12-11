package com.example.mywallet.repository;

import com.example.mywallet.model.Budget;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface BudgetRepository extends JpaRepository<Budget, Long> {
    List<Budget> findByUsernameOrderByCategoryAsc(String username);
    Optional<Budget> findByUsernameAndCategory(String username, String category);
    long countByUsername(String username);
}
