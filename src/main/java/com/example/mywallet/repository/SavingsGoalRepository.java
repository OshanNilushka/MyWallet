package com.example.mywallet.repository;

import com.example.mywallet.model.SavingsGoal;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface SavingsGoalRepository extends JpaRepository<SavingsGoal, Long> {
    List<SavingsGoal> findByUsernameOrderByCreatedAtDescIdDesc(String username);
    long countByUsername(String username);
}
