import { ACCOUNT_ROLE } from "@iam/shared";
import type {
  UpdateUserProfileInput,
  UserDetails,
  UserSummary
} from "@iam/shared";
import type { UserEntity } from "./user.model.js";
import { InMemoryUserRepository } from "./user.repository.js";

export class UserNotFoundError extends Error {
  constructor(id: string) {
    super(`User ${id} was not found.`);
    this.name = "UserNotFoundError";
  }
}

/** Public profile of an account: no credentials, no role. */
export function toUserDetails({ id, displayName, email, department, jobTitle, status }: UserEntity): UserDetails {
  return { id, displayName, email, department, jobTitle, status };
}

/**
 * Management of the ordinary user accounts by an administrator. Administrator
 * accounts are not managed here: they are neither listed nor editable.
 */
export class UserService {
  constructor(private readonly repository: InMemoryUserRepository) {}

  private findManagedUser(id: string): UserEntity {
    const user = this.repository.findById(id);
    if (!user || user.role !== ACCOUNT_ROLE.USER) {
      throw new UserNotFoundError(id);
    }
    return user;
  }

  listUsers(): UserSummary[] {
    return this.repository
      .findAll()
      .filter((user) => user.role === ACCOUNT_ROLE.USER)
      .map(({ id, displayName, email, department, status }) => ({
        id,
        displayName,
        email,
        department,
        status
      }));
  }

  getUser(id: string): UserDetails {
    return toUserDetails(this.findManagedUser(id));
  }

  updateProfile(id: string, input: UpdateUserProfileInput): UserDetails {
    const user = this.findManagedUser(id);

    return toUserDetails(this.repository.save({
      ...user,
      displayName: input.displayName,
      email: input.email,
      department: input.department,
      jobTitle: input.jobTitle
    }));
  }
}
