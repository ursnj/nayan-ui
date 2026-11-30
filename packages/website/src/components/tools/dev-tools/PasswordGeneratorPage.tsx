import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import { passwordGeneratorTags } from '@/services/Tags';
import { PasswordGeneratorContent } from './DevToolsContent';
import PasswordGenerator from './PasswordGenerator';

const PasswordGeneratorPage = () => {
  return (
    <Sidebar title="Password Generator">
      <PasswordGenerator />

      <PasswordGeneratorContent />

      <SubHeader title="Tags">
        <TagsList type="tools" tags={passwordGeneratorTags} />
      </SubHeader>
    </Sidebar>
  );
};

export default PasswordGeneratorPage;
