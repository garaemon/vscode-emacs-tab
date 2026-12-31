import { IIndentRules } from '../indentRules';
import { CPP_RULES } from './cpp';

/** The rules for the declarations and expressions that Objective-C adds to C and C++. */
export const OBJECTIVE_C_RULES: IIndentRules = {
  ...CPP_RULES,
  statementLists: new Set([
    ...CPP_RULES.statementLists, 'class_interface', 'class_implementation', 'category_interface',
    'category_implementation', 'protocol_declaration', 'implementation_definition',
    'qualified_protocol_interface_declaration',
  ]),
  bodies: new Set([...CPP_RULES.bodies, 'instance_variables']),
  // A method starts with "- (void)" or "+ (void)".
  leadingOperator: new RegExp(String.raw`(?![-+]\s*(?:\(|$))${CPP_RULES.leadingOperator.source}`),
  lambdas: new Set([...CPP_RULES.lambdas, 'block_literal']),
};
