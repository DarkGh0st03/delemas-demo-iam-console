import { ACCOUNT_ROLE, ACCOUNT_STATUS } from "@iam/shared";
import type { UserEntity } from "./user.model.js";

/**
 * Accounts of the in-memory mock database: seven ordinary users and one
 * administrator. Passwords are stored only as scrypt verifiers; the local
 * demonstration credentials are listed in the README.
 */
const DEFAULT_USERS: UserEntity[] = [
  {
    id: "usr-001",
    username: "alice",
    passwordVerifier: "scrypt$16384$8$1$wg5IpTWota2Z2KFqLPUiOQ$TmVo_XBEJc-_5sfTTo3OFL25Jvi8OLUkhksxX4WteLE",
    role: ACCOUNT_ROLE.USER,
    displayName: "Alice Romano",
    email: "alice.romano@example.test",
    department: "Engineering",
    jobTitle: "Software Engineer",
    status: ACCOUNT_STATUS.ACTIVE
  },
  {
    id: "usr-002",
    username: "marco",
    passwordVerifier: "scrypt$16384$8$1$-LY7F5bWOFM2WdQc6vCVNA$dUACulORb7YIlvV0bTLpY-iYeevAYgVAKWu6APLnvis",
    role: ACCOUNT_ROLE.USER,
    displayName: "Marco Bianchi",
    email: "marco.bianchi@example.test",
    department: "Finance",
    jobTitle: "Financial Analyst",
    status: ACCOUNT_STATUS.ACTIVE
  },
  {
    id: "usr-003",
    username: "sara",
    passwordVerifier: "scrypt$16384$8$1$GdKG8EsQI74wkbQmAcB_4Q$bJ6OUBO019vPWNIzWWv2h77Rthg3F1VtcJa6wUn-obU",
    role: ACCOUNT_ROLE.USER,
    displayName: "Sara Conti",
    email: "sara.conti@example.test",
    department: "Human Resources",
    jobTitle: "HR Specialist",
    status: ACCOUNT_STATUS.ACTIVE
  },
  {
    id: "usr-004",
    username: "luca",
    passwordVerifier: "scrypt$16384$8$1$0hNi6jg-xxgUjnfrFKDnqA$bqh39rGc_t_WIjVzf1JHBPw95yeQea8RXlmGTaUdC78",
    role: ACCOUNT_ROLE.USER,
    displayName: "Luca Ferrari",
    email: "luca.ferrari@example.test",
    department: "Engineering",
    jobTitle: "DevOps Engineer",
    status: ACCOUNT_STATUS.ACTIVE
  },
  {
    id: "usr-005",
    username: "giulia",
    passwordVerifier: "scrypt$16384$8$1$xybljkp94sOHxFTCBJEJ8Q$TRjil3x7rEtQxjcsgJMuXGapK5qd5_fjoCBBEcUDV7Q",
    role: ACCOUNT_ROLE.USER,
    displayName: "Giulia Esposito",
    email: "giulia.esposito@example.test",
    department: "Marketing",
    jobTitle: "Marketing Manager",
    status: ACCOUNT_STATUS.ACTIVE
  },
  {
    id: "usr-006",
    username: "davide",
    passwordVerifier: "scrypt$16384$8$1$nlF5IOPdVSwMs4g3ximj4w$8pZNMOGVm4B_YhUJWVscd7V2IomiXGPQeRP_3brqVEU",
    role: ACCOUNT_ROLE.USER,
    displayName: "Davide Ricci",
    email: "davide.ricci@example.test",
    department: "Finance",
    jobTitle: "Accountant",
    status: ACCOUNT_STATUS.ACTIVE
  },
  {
    id: "usr-007",
    username: "elena",
    passwordVerifier: "scrypt$16384$8$1$7Kjv8dI3FTRmSwOIYoLuKA$OaWGK4rJnSKcB011Yi5cXvnvnNJ9a7_3oK_2dK4IXKY",
    role: ACCOUNT_ROLE.USER,
    displayName: "Elena Moretti",
    email: "elena.moretti@example.test",
    department: "Sales",
    jobTitle: "Account Executive",
    status: ACCOUNT_STATUS.ACTIVE
  },
  {
    id: "adm-001",
    username: "admin",
    passwordVerifier: "scrypt$16384$8$1$7v9WNRw7ffNa0V05OPqaaQ$SUj9z0G24a9WaV0m14-FyIYuS1ezsbKEqtKOAlnv4B4",
    role: ACCOUNT_ROLE.ADMIN,
    displayName: "IAM Administrator",
    email: "admin@example.test",
    department: "IT Administration",
    jobTitle: "Identity Administrator",
    status: ACCOUNT_STATUS.ACTIVE
  }
];

export class InMemoryUserRepository {
  private readonly users = new Map<string, UserEntity>();

  constructor(seed: UserEntity[] = DEFAULT_USERS) {
    for (const user of seed) {
      this.users.set(user.id, structuredClone(user));
    }
  }

  findAll(): UserEntity[] {
    return [...this.users.values()].map((user) => structuredClone(user));
  }

  findByUsername(username: string): UserEntity | undefined {
    for (const user of this.users.values()) {
      if (user.username === username) return structuredClone(user);
    }
    return undefined;
  }

  findById(id: string): UserEntity | undefined {
    const user = this.users.get(id);
    return user ? structuredClone(user) : undefined;
  }

  save(user: UserEntity): UserEntity {
    this.users.set(user.id, structuredClone(user));
    return structuredClone(user);
  }
}
