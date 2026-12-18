/** Slovenian message for a Firebase Auth sign-in error code. */
export function loginErrorMessage(code: string | undefined): string {
  switch (code) {
    case "auth/invalid-credential":
    case "auth/invalid-email":
    case "auth/user-not-found":
    case "auth/wrong-password":
      return "E-naslov ali geslo ni pravilno.";
    case "auth/user-disabled":
      return "Ta račun je onemogočen.";
    case "auth/too-many-requests":
      return "Preveč poskusov. Počakajte nekaj minut in poskusite znova.";
    case "auth/network-request-failed":
      return "Ni internetne povezave. Preverite povezavo in poskusite znova.";
    default:
      return "Prijava ni uspela. Poskusite znova.";
  }
}
