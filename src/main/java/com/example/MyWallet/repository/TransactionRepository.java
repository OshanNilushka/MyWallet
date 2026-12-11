package com.example.mywallet.repository;

import com.example.mywallet.model.Transaction;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface TransactionRepository extends JpaRepository<Transaction, Long>, JpaSpecificationExecutor<Transaction> {

    List<Transaction> findByUsernameOrderByDateDescIdDesc(String username);

    List<Transaction> findByUsernameAndDateBetweenOrderByDateDescIdDesc(
            String username, LocalDate startDate, LocalDate endDate);

    long countByUsername(String username);
}
