-- AddSignInMaxAgeToClients: adds sign_in_max_age to clients.

ALTER TABLE "clients" ADD COLUMN "sign_in_max_age" INTEGER;
