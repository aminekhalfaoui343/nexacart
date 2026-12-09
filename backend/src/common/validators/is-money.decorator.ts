import {
  registerDecorator,
  ValidationArguments,
  ValidationOptions,
} from "class-validator";

import {
  isMoneyString,
  isPositiveMoneyString,
} from "../money.js";

function registerMoneyValidator(
  name: string,
  predicate: (value: unknown) => boolean,
  defaultMessage: string,
  validationOptions?: ValidationOptions,
) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name,
      target: object.constructor,
      propertyName,
      options: validationOptions,
      validator: {
        validate(value: unknown) {
          return predicate(value);
        },
        defaultMessage(args: ValidationArguments) {
          return args.property + " " + defaultMessage;
        },
      },
    });
  };
}

export function IsMoneyString(validationOptions?: ValidationOptions) {
  return registerMoneyValidator(
    "isMoneyString",
    isMoneyString,
    "must be a non-negative decimal string with up to 3 decimal places and at most 9 integer digits",
    validationOptions,
  );
}

export function IsPositiveMoneyString(validationOptions?: ValidationOptions) {
  return registerMoneyValidator(
    "isPositiveMoneyString",
    isPositiveMoneyString,
    "must be a positive decimal string with up to 3 decimal places and at most 9 integer digits",
    validationOptions,
  );
}
