import { PhoneNumberRegisterInput } from '@shared/service-proxies/service-proxies';

export class RegisterModel extends PhoneNumberRegisterInput {
    public passwordRepeat: string;
}
